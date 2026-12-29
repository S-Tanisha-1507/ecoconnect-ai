import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import { BOOTSTRAP_ADMIN_EMAIL, clampStr } from '../lib/constants';
import type { SupportedLanguage, UserNotification, UserProfile, UserRole } from '../types';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isSigningIn: boolean;
  authError: string | null;
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => Promise<void>;
  signInWithGoogle: () => Promise<UserProfile | null>;
  logout: () => Promise<void>;
  updateProfileFields: (fields: {
    displayName?: string;
    neighborhood?: string;
    language?: SupportedLanguage;
  }) => Promise<void>;
  refreshProfile: () => Promise<void>;
  activeRole: UserRole;
  authorizedRoles: UserRole[];
  hasAdminAccess: boolean;
  isLegacySingleRole: boolean;
  switchRole: (targetRole: UserRole) => Promise<void>;
  isAdmin: boolean;
  isCollector: boolean;
  isRecycler: boolean;
  notifications: UserNotification[];
  unreadNotificationCount: number;
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const ROLE_ORDER: UserRole[] = ['citizen', 'collector', 'recycler', 'admin'];

function computeAuthorizedRoles(
  profile: UserProfile | null,
  hasAdminGrant: boolean,
): UserRole[] {
  const allowed = new Set<UserRole>(['citizen']);
  if (hasAdminGrant) {
    ROLE_ORDER.forEach((r) => allowed.add(r));
  } else if (profile) {
    if (Array.isArray(profile.authorizedRoles) && profile.authorizedRoles.length > 0) {
      for (const r of profile.authorizedRoles) {
        if (r === 'citizen' || r === 'collector' || r === 'recycler') {
          allowed.add(r);
        }
      }
    } else if (profile.role === 'collector' || profile.role === 'recycler') {
      allowed.add(profile.role);
    }
  }
  return ROLE_ORDER.filter((r) => allowed.has(r));
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [hasAdminMarker, setHasAdminMarker] = useState(false);
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [language, setLanguageState] = useState<SupportedLanguage>('en');
  const inFlightProfileRef = useRef<{ uid: string; promise: Promise<UserProfile | null> } | null>(
    null,
  );

  const checkAdminMarker = async (firebaseUser: User): Promise<boolean> => {
    try {
      const markerSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
      const exists = markerSnap.exists();
      setHasAdminMarker(exists);
      return exists;
    } catch {
      setHasAdminMarker(false);
      return false;
    }
  };

  const ensureUserProfile = (firebaseUser: User): Promise<UserProfile | null> => {
    if (inFlightProfileRef.current && inFlightProfileRef.current.uid === firebaseUser.uid) {
      return inFlightProfileRef.current.promise;
    }

    const promise = (async (): Promise<UserProfile | null> => {
      const userRef = doc(db, 'users', firebaseUser.uid);
      const path = `users/${firebaseUser.uid}`;
      let operationType: OperationType = OperationType.GET;

      try {
        // Ensure a fresh auth token is attached before first Firestore call
        await firebaseUser.getIdToken();

        const [snap] = await Promise.all([getDoc(userRef), checkAdminMarker(firebaseUser)]);
        const normalizedEmail = firebaseUser.email
          ? clampStr(firebaseUser.email.toLowerCase(), 160)
          : '';

        if (snap.exists()) {
          const data = snap.data() as UserProfile;
          // Backfill email once for legacy profiles so admins can search by email
          if (normalizedEmail && !data.email) {
            try {
              await updateDoc(userRef, {
                email: normalizedEmail,
                updatedAt: serverTimestamp(),
              });
              data.email = normalizedEmail;
            } catch {
              // non-blocking backfill
            }
          }
          setProfile(data);
          setLanguageState(data.language || 'en');
          return data;
        }

        const isBootstrapAdmin =
          Boolean(firebaseUser.emailVerified) &&
          firebaseUser.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();

        const initialRole: UserRole = isBootstrapAdmin ? 'admin' : 'citizen';
        const initialAuthorizedRoles: UserRole[] = isBootstrapAdmin
          ? ['citizen', 'collector', 'recycler', 'admin']
          : ['citizen'];
        const displayName =
          clampStr(
            firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Community Member',
            100,
          ) || 'Community Member';

        const newProfilePayload = {
          uid: firebaseUser.uid,
          displayName,
          email: normalizedEmail,
          role: initialRole,
          authorizedRoles: initialAuthorizedRoles,
          language: 'en' as SupportedLanguage,
          neighborhood: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        operationType = OperationType.CREATE;
        try {
          await setDoc(userRef, newProfilePayload);
        } catch (writeError) {
          // Handle cross-tab race where profile was created milliseconds earlier
          const retrySnap = await getDoc(userRef).catch(() => null);
          if (retrySnap && retrySnap.exists()) {
            const existingData = retrySnap.data() as UserProfile;
            setProfile(existingData);
            setLanguageState(existingData.language || 'en');
            return existingData;
          }
          throw writeError;
        }

        const localProfile: UserProfile = {
          uid: firebaseUser.uid,
          displayName,
          email: normalizedEmail,
          role: initialRole,
          authorizedRoles: initialAuthorizedRoles,
          language: 'en',
          neighborhood: '',
        };
        setProfile(localProfile);
        return localProfile;
      } catch (error) {
        console.error('Failed to load or create user profile:', error);
        if (error instanceof Error && error.message.toLowerCase().includes('permission')) {
          handleFirestoreError(error, operationType, path);
        }
        setAuthError('Could not load your account profile. Please try signing in again.');
        return null;
      } finally {
        if (inFlightProfileRef.current?.uid === firebaseUser.uid) {
          inFlightProfileRef.current = null;
        }
      }
    })();

    inFlightProfileRef.current = { uid: firebaseUser.uid, promise };
    return promise;
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthError(null);
      if (firebaseUser) {
        try {
          await ensureUserProfile(firebaseUser);
        } catch {
          // error state already logged
        }
      } else {
        setProfile(null);
        setHasAdminMarker(false);
        setNotifications([]);
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Real-time sync for the signed-in user's profile, admin marker, and notifications
  useEffect(() => {
    if (!user) return;
    const uid = user.uid;

    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as UserProfile;
          setProfile(data);
          if (data.language) {
            setLanguageState(data.language);
          }
        }
      },
      () => {
        // ignore transient errors before initial profile creation
      },
    );

    const unsubAdmin = onSnapshot(
      doc(db, 'admins', uid),
      (snap) => {
        setHasAdminMarker(snap.exists());
      },
      () => {
        setHasAdminMarker(false);
      },
    );

    const notifQuery = query(
      collection(db, 'notifications'),
      where('userId', '==', uid),
      limit(15),
    );
    const unsubNotifs = onSnapshot(
      notifQuery,
      (snap) => {
        const rows = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<UserNotification, 'id'>),
        }));
        rows.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setNotifications(rows);
      },
      () => {
        setNotifications([]);
      },
    );

    return () => {
      unsubProfile();
      unsubAdmin();
      unsubNotifs();
    };
  }, [user?.uid]);

  useEffect(() => {
    document.documentElement.lang = language || 'en';
  }, [language]);

  const signInWithGoogle = async (): Promise<UserProfile | null> => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      if (credential.user) {
        return await ensureUserProfile(credential.user);
      }
      return null;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Sign-in failed.';
      if (message.includes('popup-closed-by-user')) {
        setAuthError('Sign-in was cancelled before completing.');
      } else if (message.includes('popup-blocked')) {
        setAuthError('Your browser blocked the sign-in popup. Please allow popups for this site and try again.');
      } else {
        setAuthError('Unable to sign in right now. Please try again.');
      }
      return null;
    } finally {
      setIsSigningIn(false);
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      setProfile(null);
      setUser(null);
      setHasAdminMarker(false);
      setNotifications([]);
    } catch (error) {
      console.error('Sign-out error:', error);
    }
  };

  const updateProfileFields = async (fields: {
    displayName?: string;
    neighborhood?: string;
    language?: SupportedLanguage;
  }) => {
    if (!user || !profile) return;
    const path = `users/${user.uid}`;
    const updates: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (fields.displayName !== undefined) {
      updates.displayName = clampStr(fields.displayName, 100) || profile.displayName;
    }
    if (fields.neighborhood !== undefined) {
      updates.neighborhood = clampStr(fields.neighborhood, 120);
    }
    if (fields.language !== undefined) {
      updates.language = fields.language;
    }
    try {
      await updateDoc(doc(db, 'users', user.uid), updates);
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              displayName: (updates.displayName as string) ?? prev.displayName,
              neighborhood: (updates.neighborhood as string) ?? prev.neighborhood,
              language: (updates.language as SupportedLanguage) ?? prev.language,
            }
          : prev,
      );
      if (fields.language) {
        setLanguageState(fields.language);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const setLanguage = async (lang: SupportedLanguage) => {
    setLanguageState(lang);
    if (user && profile) {
      try {
        await updateProfileFields({ language: lang });
      } catch {
        // non-blocking preference sync
      }
    }
  };

  const refreshProfile = async () => {
    if (!user) return;
    await ensureUserProfile(user);
  };

  const isBootstrapAdmin =
    Boolean(user?.emailVerified) &&
    user?.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();
  const hasAdminAccess = isBootstrapAdmin || hasAdminMarker;
  const authorizedRoles = computeAuthorizedRoles(profile, hasAdminAccess);
  const isLegacySingleRole =
    !hasAdminAccess &&
    Boolean(profile) &&
    !Array.isArray(profile?.authorizedRoles) &&
    (profile?.role === 'collector' || profile?.role === 'recycler');

  const activeRole: UserRole =
    profile && authorizedRoles.includes(profile.role) ? profile.role : 'citizen';

  const switchRole = async (targetRole: UserRole) => {
    if (!user || !profile) {
      throw new Error('You must be signed in to switch roles.');
    }
    if (!authorizedRoles.includes(targetRole)) {
      throw new Error('Your account is not authorized for that role. Request access from an administrator.');
    }
    if (targetRole === activeRole) {
      return;
    }
    if (isLegacySingleRole && targetRole === 'citizen') {
      throw new Error(
        'Ask an administrator to save your authorized roles in the Admin Console before switching to Citizen view so you keep your assigned role access.',
      );
    }

    try {
      await updateDoc(doc(db, 'users', user.uid), {
        role: targetRole,
        updatedAt: serverTimestamp(),
      });
      setProfile((prev) => (prev ? { ...prev, role: targetRole } : prev));
    } catch (error) {
      console.error('Role switch rejected:', error);
      throw new Error('Could not switch role. Please confirm your account has permission for this role.');
    }
  };

  const markNotificationRead = async (notificationId: string) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'notifications', notificationId), { read: true });
    } catch {
      // non-blocking UI dismissal
    }
  };

  const markAllNotificationsRead = async () => {
    if (!user) return;
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;
    try {
      const batch = writeBatch(db);
      for (const n of unread) {
        batch.update(doc(db, 'notifications', n.id), { read: true });
      }
      await batch.commit();
    } catch {
      // non-blocking UI dismissal
    }
  };

  const unreadNotificationCount = notifications.filter((n) => !n.read).length;

  const isAdmin = activeRole === 'admin' && hasAdminAccess;
  const isCollector = activeRole === 'collector' || (activeRole === 'admin' && hasAdminAccess);
  const isRecycler = activeRole === 'recycler' || (activeRole === 'admin' && hasAdminAccess);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        isSigningIn,
        authError,
        language,
        setLanguage,
        signInWithGoogle,
        logout,
        updateProfileFields,
        refreshProfile,
        activeRole,
        authorizedRoles,
        hasAdminAccess,
        isLegacySingleRole,
        switchRole,
        isAdmin,
        isCollector,
        isRecycler,
        notifications,
        unreadNotificationCount,
        markNotificationRead,
        markAllNotificationsRead,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
