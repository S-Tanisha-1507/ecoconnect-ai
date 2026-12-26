import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import { BOOTSTRAP_ADMIN_EMAIL, clampStr } from '../lib/constants';
import type { SupportedLanguage, UserProfile, UserRole } from '../types';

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
  isAdmin: boolean;
  isCollector: boolean;
  isRecycler: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [language, setLanguageState] = useState<SupportedLanguage>('en');
  const inFlightProfileRef = useRef<{ uid: string; promise: Promise<UserProfile | null> } | null>(
    null,
  );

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

        const snap = await getDoc(userRef);
        if (snap.exists()) {
          const data = snap.data() as UserProfile;
          setProfile(data);
          setLanguageState(data.language || 'en');
          return data;
        }

        const isBootstrapAdmin =
          firebaseUser.emailVerified &&
          firebaseUser.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();

        const initialRole: UserRole = isBootstrapAdmin ? 'admin' : 'citizen';
        const displayName =
          clampStr(
            firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Community Member',
            100,
          ) || 'Community Member';

        const newProfilePayload = {
          uid: firebaseUser.uid,
          displayName,
          role: initialRole,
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
          role: initialRole,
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
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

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
  const isAdmin = profile?.role === 'admin' || isBootstrapAdmin;
  const isCollector = isAdmin || profile?.role === 'collector';
  const isRecycler = isAdmin || profile?.role === 'recycler';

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
        isAdmin,
        isCollector,
        isRecycler,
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
