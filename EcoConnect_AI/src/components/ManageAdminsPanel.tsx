import { useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  History,
  Loader2,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  UserPlus,
  X,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { BOOTSTRAP_ADMIN_EMAIL, clampStr, formatFirestoreDate } from '../lib/constants';
import type {
  AdminActivityLog,
  AdminMarker,
  UserProfile,
  UserRole,
} from '../types';
import { useAuth } from './AuthContext';

interface ManageAdminsPanelProps {
  users: UserProfile[];
  onRefreshUsers: () => Promise<void>;
}

interface ConfirmAction {
  type: 'promote' | 'revoke';
  target: UserProfile;
}

const ROLE_ORDER: UserRole[] = ['citizen', 'collector', 'recycler', 'admin'];

function getUserRoles(u: UserProfile, hasMarker: boolean): UserRole[] {
  const allowed = new Set<UserRole>(['citizen']);
  if (Array.isArray(u.authorizedRoles) && u.authorizedRoles.length > 0) {
    for (const r of u.authorizedRoles) {
      if (ROLE_ORDER.includes(r)) allowed.add(r);
    }
  } else if (u.role === 'collector' || u.role === 'recycler' || u.role === 'admin') {
    allowed.add(u.role);
  }
  if (hasMarker) allowed.add('admin');
  return ROLE_ORDER.filter((r) => allowed.has(r));
}

function isBootstrapEmail(email?: string): boolean {
  return Boolean(email && email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase());
}

export function ManageAdminsPanel({ users, onRefreshUsers }: ManageAdminsPanelProps) {
  const { user, profile, isAdmin } = useAuth();
  const [adminMarkers, setAdminMarkers] = useState<AdminMarker[]>([]);
  const [logs, setLogs] = useState<AdminActivityLog[]>([]);
  const [loadingMarkers, setLoadingMarkers] = useState(true);
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [search, setSearch] = useState('');
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const [processing, setProcessing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedUid, setCopiedUid] = useState<string | null>(null);

  // Live subscription to authoritative admin markers and audit logs
  useEffect(() => {
    if (!user || !isAdmin) return;
    setLoadingMarkers(true);
    setLoadingLogs(true);

    const unsubAdmins = onSnapshot(
      query(collection(db, 'admins'), limit(100)),
      (snap) => {
        const rows = snap.docs.map((d) => ({
          ...(d.data() as AdminMarker),
          uid: d.id,
        }));
        rows.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setAdminMarkers(rows);
        setLoadingMarkers(false);
      },
      (err) => {
        setLoadingMarkers(false);
        handleFirestoreError(err, OperationType.LIST, 'admins');
      },
    );

    const unsubLogs = onSnapshot(
      query(collection(db, 'admin_activity_logs'), limit(40)),
      (snap) => {
        const rows = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AdminActivityLog, 'id'>),
        }));
        rows.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setLogs(rows);
        setLoadingLogs(false);
      },
      (err) => {
        setLoadingLogs(false);
        handleFirestoreError(err, OperationType.LIST, 'admin_activity_logs');
      },
    );

    return () => {
      unsubAdmins();
      unsubLogs();
    };
  }, [user?.uid, isAdmin]);

  // Close confirmation modal on Escape
  useEffect(() => {
    if (!confirmAction) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !processing) {
        setConfirmAction(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmAction, processing]);

  const markerByUid = useMemo(() => {
    const map = new Map<string, AdminMarker>();
    for (const m of adminMarkers) {
      map.set(m.uid, m);
    }
    return map;
  }, [adminMarkers]);

  // Combine marker docs with any signed-in/registered bootstrap admin so the count is always accurate
  const currentAdmins = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{
      uid: string;
      displayName: string;
      email: string;
      grantedByName: string;
      createdAt?: AdminMarker['createdAt'];
      isBootstrap: boolean;
      hasMarker: boolean;
      profile?: UserProfile;
    }> = [];

    for (const m of adminMarkers) {
      seen.add(m.uid);
      const u = users.find((row) => row.uid === m.uid);
      const email = m.email || u?.email || '';
      list.push({
        uid: m.uid,
        displayName: u?.displayName || m.displayName || 'Administrator',
        email,
        grantedByName: m.grantedByName || 'System',
        createdAt: m.createdAt,
        isBootstrap: isBootstrapEmail(email),
        hasMarker: true,
        profile: u,
      });
    }

    for (const u of users) {
      if (!seen.has(u.uid) && isBootstrapEmail(u.email)) {
        seen.add(u.uid);
        list.push({
          uid: u.uid,
          displayName: u.displayName,
          email: u.email || BOOTSTRAP_ADMIN_EMAIL,
          grantedByName: 'Bootstrap Configuration',
          createdAt: u.createdAt,
          isBootstrap: true,
          hasMarker: false,
          profile: u,
        });
      }
    }

    // Fallback if signed-in bootstrap admin isn't in loaded users slice yet
    if (
      user &&
      isBootstrapEmail(user.email || undefined) &&
      !seen.has(user.uid)
    ) {
      list.push({
        uid: user.uid,
        displayName: profile?.displayName || user.displayName || 'Administrator',
        email: user.email || BOOTSTRAP_ADMIN_EMAIL,
        grantedByName: 'Bootstrap Configuration',
        hasMarker: false,
        isBootstrap: true,
        profile: profile || undefined,
      });
    }

    return list;
  }, [adminMarkers, users, user, profile]);

  const totalAdminCount = currentAdmins.length;

  const eligibleUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const adminUids = new Set(currentAdmins.map((a) => a.uid));
    return users.filter((u) => {
      if (adminUids.has(u.uid)) return false;
      if (!q) return true;
      return (
        u.displayName.toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q)
      );
    });
  }, [users, currentAdmins, search]);

  const filteredAdmins = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return currentAdmins;
    return currentAdmins.filter(
      (a) =>
        a.displayName.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        a.uid.toLowerCase().includes(q),
    );
  }, [currentAdmins, search]);

  const handleCopyUid = async (uid: string) => {
    try {
      await navigator.clipboard.writeText(uid);
      setCopiedUid(uid);
      window.setTimeout(() => setCopiedUid((c) => (c === uid ? null : c)), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  const executePromote = async (target: UserProfile) => {
    if (!user || !isAdmin) return;
    setProcessing(true);
    setError(null);
    setNotice(null);
    try {
      const actorName = clampStr(profile?.displayName || user.displayName || 'Administrator', 100);
      const actorEmail = clampStr((user.email || profile?.email || '').toLowerCase(), 160);
      const targetEmail = clampStr((target.email || '').toLowerCase(), 160);

      const batch = writeBatch(db);

      // Ensure bootstrap actor also has a marker doc before computing authoritative adminCount
      let extraBootstrapCount = 0;
      if (isBootstrapEmail(user.email || undefined) && !markerByUid.has(user.uid)) {
        batch.set(doc(db, 'admins', user.uid), {
          uid: user.uid,
          displayName: actorName,
          email: actorEmail,
          grantedByUid: user.uid,
          grantedByName: 'Bootstrap Configuration',
          createdAt: serverTimestamp(),
        });
        extraBootstrapCount = 1;
      }

      // 1. Authoritative admin privilege marker
      batch.set(doc(db, 'admins', target.uid), {
        uid: target.uid,
        displayName: clampStr(target.displayName, 100) || 'Administrator',
        email: targetEmail,
        grantedByUid: user.uid,
        grantedByName: actorName,
        createdAt: serverTimestamp(),
      });

      // 2. Sync authorizedRoles on user profile (keeps existing roles + adds 'admin')
      const existingRoles = getUserRoles(target, markerByUid.has(target.uid));
      const nextAuthorized = ROLE_ORDER.filter((r) => r === 'admin' || existingRoles.includes(r));
      batch.update(doc(db, 'users', target.uid), {
        authorizedRoles: nextAuthorized,
        updatedAt: serverTimestamp(),
      });

      // 3. Update authoritative admin count guard
      const nextCount = Math.max(2, adminMarkers.length + extraBootstrapCount + 1);
      batch.set(doc(db, 'admin_meta', 'state'), {
        adminCount: nextCount,
        updatedAt: serverTimestamp(),
      });

      // 4. Notify newly promoted administrator in real time
      batch.set(doc(collection(db, 'notifications')), {
        userId: target.uid,
        type: 'role_promoted',
        title: 'Administrator Access Granted',
        message: `${actorName} promoted your EcoConnect AI account to Administrator. Open Switch Role to access the Admin Console.`,
        read: false,
        actorName,
        createdAt: serverTimestamp(),
      });

      // 5. Immutable Admin Activity Log entry
      batch.set(doc(collection(db, 'admin_activity_logs')), {
        actorUid: user.uid,
        actorName,
        targetUid: target.uid,
        targetName: clampStr(target.displayName, 100) || 'User',
        targetEmail,
        action: 'promote_admin',
        details: clampStr(
          `Granted full Administrator access (authorized roles: ${nextAuthorized.join(', ')}).`,
          400,
        ),
        createdAt: serverTimestamp(),
      });

      await batch.commit();
      setConfirmAction(null);
      setNotice(
        `${target.displayName} has been promoted to Administrator and notified. They can now switch into the Admin Console using their existing login.`,
      );
      await onRefreshUsers();
    } catch (err) {
      setError('Could not promote user to Administrator. Verify your admin permissions and try again.');
      handleFirestoreError(err, OperationType.WRITE, `admins/${target.uid}`);
    } finally {
      setProcessing(false);
    }
  };

  const executeRevoke = async (target: UserProfile) => {
    if (!user || !isAdmin) return;
    if (totalAdminCount <= 1) {
      setError('Cannot revoke the last remaining administrator. Promote another user first.');
      setConfirmAction(null);
      return;
    }
    if (isBootstrapEmail(target.email)) {
      setError(
        'The bootstrap administrator email is protected in security rules and cannot be revoked from the dashboard.',
      );
      setConfirmAction(null);
      return;
    }

    setProcessing(true);
    setError(null);
    setNotice(null);
    try {
      const actorName = clampStr(profile?.displayName || user.displayName || 'Administrator', 100);
      const targetEmail = clampStr((target.email || '').toLowerCase(), 160);
      const hasMarker = markerByUid.has(target.uid);
      if (!hasMarker) {
        setError('This administrator does not have a removable marker document.');
        setConfirmAction(null);
        setProcessing(false);
        return;
      }

      const batch = writeBatch(db);

      // 1. Update adminCount guard FIRST / atomically so rules verify >= 1 remains
      const nextCount = Math.max(1, adminMarkers.length - (hasMarker ? 1 : 0));
      batch.set(doc(db, 'admin_meta', 'state'), {
        adminCount: nextCount,
        updatedAt: serverTimestamp(),
      });

      // 2. Remove authoritative admin marker
      batch.delete(doc(db, 'admins', target.uid));

      // 3. Remove 'admin' from authorizedRoles and fall back active role if needed
      const existingRoles = getUserRoles(target, false).filter((r) => r !== 'admin');
      const nextAuthorized: UserRole[] = existingRoles.length > 0 ? existingRoles : ['citizen'];
      const nextActiveRole: UserRole =
        target.role === 'admin' || !nextAuthorized.includes(target.role)
          ? 'citizen'
          : target.role;

      batch.update(doc(db, 'users', target.uid), {
        authorizedRoles: nextAuthorized,
        role: nextActiveRole,
        updatedAt: serverTimestamp(),
      });

      // 4. Notify affected account
      batch.set(doc(collection(db, 'notifications')), {
        userId: target.uid,
        type: 'role_revoked',
        title: 'Administrator Access Removed',
        message: `${actorName} removed Administrator privileges from your EcoConnect AI account. Your other assigned roles remain intact.`,
        read: false,
        actorName,
        createdAt: serverTimestamp(),
      });

      // 5. Immutable Admin Activity Log entry
      batch.set(doc(collection(db, 'admin_activity_logs')), {
        actorUid: user.uid,
        actorName,
        targetUid: target.uid,
        targetName: clampStr(target.displayName, 100) || 'User',
        targetEmail,
        action: 'revoke_admin',
        details: clampStr(
          `Revoked Administrator access (remaining authorized roles: ${nextAuthorized.join(', ')}).`,
          400,
        ),
        createdAt: serverTimestamp(),
      });

      await batch.commit();
      setConfirmAction(null);
      setNotice(`Administrator privileges revoked for ${target.displayName}.`);
      await onRefreshUsers();
    } catch (err) {
      setError('Could not revoke Administrator privileges. Ensure at least one other active administrator remains.');
      handleFirestoreError(err, OperationType.WRITE, `admins/${target.uid}`);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header KPI & Search Bar */}
      <section className="bg-white border border-[#DCE4DE] rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#132219] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#14532D]" aria-hidden="true" />
              Manage Administrators
            </h2>
            <p className="text-xs text-[#4A5D52] mt-0.5 leading-relaxed">
              Promote registered accounts to Administrator, revoke privileges with confirmation, and audit every role change. Changes are enforced by Firestore Security Rules.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="px-3.5 py-2 bg-[#E6F4EE] border border-[#B6DFCD] rounded-lg text-center">
              <p className="text-lg font-bold text-[#14532D] leading-none tabular-nums">
                {totalAdminCount}
              </p>
              <p className="text-[11px] font-medium text-[#065F46] mt-0.5">Active Admins</p>
            </div>
            <div className="px-3.5 py-2 bg-[#F6F8F6] border border-[#DCE4DE] rounded-lg text-center">
              <p className="text-lg font-bold text-[#132219] leading-none tabular-nums">
                {users.length}
              </p>
              <p className="text-[11px] font-medium text-[#4A5D52] mt-0.5">Users</p>
            </div>
          </div>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-[#7B8E82] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <label htmlFor="admin-user-search" className="sr-only">
            Search users by name, email, or user ID
          </label>
          <input
            id="admin-user-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search registered users or admins by name, email, or user ID..."
            className="w-full pl-9 pr-9 py-2.5 text-sm bg-[#F6F8F6] border border-[#DCE4DE] rounded-lg"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#7B8E82] hover:text-[#132219] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </section>

      {notice && (
        <div
          role="status"
          className="bg-[#E6F4EE] border border-[#B6DFCD] text-[#065F46] px-4 py-3 rounded-lg text-sm flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] px-4 py-3 rounded-lg text-sm flex items-center gap-2"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Active Administrators List */}
      <section className="bg-white border border-[#DCE4DE] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#DCE4DE] flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#132219]">Current Administrators</h3>
            <p className="text-xs text-[#4A5D52]">
              Every administrator holds equal oversight and admin-management permissions.
            </p>
          </div>
          {totalAdminCount <= 1 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-[#FEF3C7] text-[#92400E] rounded-md shrink-0">
              <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
              Last admin protected
            </span>
          )}
        </div>

        {loadingMarkers ? (
          <div className="p-8 text-center text-sm text-[#4A5D52]">Loading administrators...</div>
        ) : filteredAdmins.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#4A5D52]">
            No administrators match your search query.
          </div>
        ) : (
          <div className="divide-y divide-[#DCE4DE]">
            {filteredAdmins.map((admin) => {
              const isSelf = admin.uid === user?.uid;
              const cannotRevoke = totalAdminCount <= 1 || admin.isBootstrap || !admin.hasMarker;
              const targetProfile: UserProfile = admin.profile || {
                uid: admin.uid,
                displayName: admin.displayName,
                email: admin.email,
                role: 'admin',
                authorizedRoles: ['citizen', 'collector', 'recycler', 'admin'],
                language: 'en',
                neighborhood: '',
              };

              return (
                <div
                  key={admin.uid}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-[#132219] truncate">
                        {admin.displayName}
                      </p>
                      {isSelf && (
                        <span className="px-2 py-0.5 text-[10px] font-semibold bg-[#E6F4EE] text-[#14532D] border border-[#B6DFCD] rounded-md">
                          You
                        </span>
                      )}
                      {admin.isBootstrap ? (
                        <span className="px-2 py-0.5 text-[10px] font-semibold bg-[#14532D] text-white rounded-md">
                          Bootstrap Admin
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 text-[10px] font-semibold bg-[#E6F4EE] text-[#065F46] rounded-md">
                          Administrator
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#4A5D52] truncate">
                      {admin.email || 'Email recorded on next sign-in'}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#7B8E82]">
                      <button
                        type="button"
                        onClick={() => void handleCopyUid(admin.uid)}
                        className="inline-flex items-center gap-1 hover:text-[#132219] cursor-pointer font-mono"
                        title="Copy user ID"
                      >
                        <span>ID: {admin.uid.slice(0, 12)}...</span>
                        {copiedUid === admin.uid ? (
                          <Check className="w-3 h-3 text-[#047857]" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                      <span>Granted by {admin.grantedByName}</span>
                      {admin.createdAt && <span>· {formatFirestoreDate(admin.createdAt)}</span>}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {admin.isBootstrap ? (
                      <span className="text-xs font-medium text-[#4A5D52] px-3 py-1.5 bg-[#F6F8F6] border border-[#DCE4DE] rounded-lg">
                        Protected account
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={cannotRevoke || processing}
                        onClick={() => setConfirmAction({ type: 'revoke', target: targetProfile })}
                        title={
                          totalAdminCount <= 1
                            ? 'At least one administrator must remain active.'
                            : 'Revoke administrator privileges'
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#991B1B] bg-[#FEE2E2]/80 border border-[#FCA5A5] hover:bg-[#FEE2E2] rounded-lg cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                      >
                        <ShieldOff className="w-3.5 h-3.5" aria-hidden="true" />
                        {isSelf ? 'Remove My Admin' : 'Revoke Admin'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Eligible Registered Users to Promote */}
      <section className="bg-white border border-[#DCE4DE] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#DCE4DE]">
          <h3 className="text-sm font-bold text-[#132219]">Promote Registered Users</h3>
          <p className="text-xs text-[#4A5D52]">
            Select any registered user account below to grant full Administrator access via Switch Role.
          </p>
        </div>

        {eligibleUsers.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#4A5D52]">
            {search
              ? 'No non-admin registered users match your search.'
              : 'All currently registered users already have administrator access.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F6F8F6] text-xs font-semibold text-[#4A5D52] border-b border-[#DCE4DE]">
                <tr>
                  <th className="px-6 py-3">User</th>
                  <th className="px-6 py-3">User ID</th>
                  <th className="px-6 py-3">Current Roles</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE4DE]">
                {eligibleUsers.map((u) => {
                  const roles = getUserRoles(u, false);
                  return (
                    <tr key={u.uid}>
                      <td className="px-6 py-3.5">
                        <p className="font-semibold text-[#132219]">{u.displayName}</p>
                        <p className="text-xs text-[#4A5D52]">
                          {u.email || 'Email not synced yet (updates on next sign-in)'}
                        </p>
                      </td>
                      <td className="px-6 py-3.5">
                        <button
                          type="button"
                          onClick={() => void handleCopyUid(u.uid)}
                          className="inline-flex items-center gap-1 text-xs font-mono text-[#4A5D52] hover:text-[#132219] cursor-pointer"
                          title="Copy user ID"
                        >
                          <span>{u.uid.slice(0, 12)}...</span>
                          {copiedUid === u.uid ? (
                            <Check className="w-3 h-3 text-[#047857]" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-semibold capitalize bg-[#E6F4EE] text-[#14532D] border border-[#B6DFCD] rounded-md">
                            Active: {u.role}
                          </span>
                          {roles
                            .filter((r) => r !== u.role)
                            .map((r) => (
                              <span
                                key={r}
                                className="inline-flex items-center px-2 py-0.5 text-[10px] font-medium capitalize bg-[#EDF2EE] text-[#4A5D52] rounded-md"
                              >
                                {r}
                              </span>
                            ))}
                        </div>
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <button
                          type="button"
                          disabled={processing}
                          onClick={() => setConfirmAction({ type: 'promote', target: u })}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg cursor-pointer disabled:opacity-50 whitespace-nowrap"
                        >
                          <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                          Make Admin
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Immutable Admin Activity Log */}
      <section className="bg-white border border-[#DCE4DE] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#DCE4DE] flex items-center gap-2">
          <History className="w-4 h-4 text-[#14532D]" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-bold text-[#132219]">Admin Activity Log</h3>
            <p className="text-xs text-[#4A5D52]">
              Append-only audit trail recording every promotion, revocation, and role assignment change.
            </p>
          </div>
        </div>

        {loadingLogs ? (
          <div className="p-8 text-center text-sm text-[#4A5D52]">Loading activity log...</div>
        ) : logs.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#4A5D52]">
            No administrative role changes logged yet.
          </div>
        ) : (
          <div className="divide-y divide-[#DCE4DE]">
            {logs.map((entry) => {
              const badgeStyle =
                entry.action === 'promote_admin'
                  ? 'bg-[#E6F4EE] text-[#065F46] border-[#B6DFCD]'
                  : entry.action === 'revoke_admin'
                    ? 'bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]'
                    : 'bg-[#EDF2EE] text-[#132219] border-[#DCE4DE]';
              const actionLabel =
                entry.action === 'promote_admin'
                  ? 'Promoted to Admin'
                  : entry.action === 'revoke_admin'
                    ? 'Admin Revoked'
                    : 'Roles Updated';

              return (
                <div
                  key={entry.id}
                  className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 text-[10px] font-semibold border rounded-md ${badgeStyle}`}
                      >
                        {actionLabel}
                      </span>
                      <span className="text-xs font-semibold text-[#132219]">
                        {entry.targetName}
                      </span>
                      {entry.targetEmail && (
                        <span className="text-xs text-[#4A5D52]">({entry.targetEmail})</span>
                      )}
                    </div>
                    <p className="text-xs text-[#4A5D52]">{entry.details}</p>
                    <p className="text-[11px] text-[#7B8E82]">
                      By <strong className="text-[#4A5D52]">{entry.actorName}</strong> · Target ID:{' '}
                      <span className="font-mono">{entry.targetUid.slice(0, 12)}...</span>
                    </p>
                  </div>
                  <span className="text-xs text-[#7B8E82] whitespace-nowrap shrink-0">
                    {formatFirestoreDate(entry.createdAt)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Confirmation Modal */}
      {confirmAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget && !processing) {
              setConfirmAction(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-confirm-title"
            className="w-full max-w-md bg-white border border-[#DCE4DE] rounded-2xl shadow-xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-[#DCE4DE] flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  confirmAction.type === 'promote'
                    ? 'bg-[#E6F4EE] text-[#14532D]'
                    : 'bg-[#FEE2E2] text-[#991B1B]'
                }`}
              >
                {confirmAction.type === 'promote' ? (
                  <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <ShieldAlert className="w-5 h-5" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0">
                <h3 id="admin-confirm-title" className="text-base font-bold text-[#132219]">
                  {confirmAction.type === 'promote'
                    ? 'Confirm Administrator Promotion'
                    : 'Confirm Administrator Revocation'}
                </h3>
                <p className="text-xs text-[#4A5D52] mt-0.5">
                  This action updates authoritative Firebase permissions and records an immutable audit log entry.
                </p>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-3.5 rounded-xl bg-[#F6F8F6] border border-[#DCE4DE] space-y-1">
                <p className="text-sm font-bold text-[#132219]">
                  {confirmAction.target.displayName}
                </p>
                <p className="text-xs text-[#4A5D52]">
                  {confirmAction.target.email || 'No email synced'}
                </p>
                <p className="text-[11px] font-mono text-[#7B8E82]">
                  UID: {confirmAction.target.uid}
                </p>
              </div>

              {confirmAction.type === 'promote' ? (
                <p className="text-xs text-[#4A5D52] leading-relaxed">
                  <strong>{confirmAction.target.displayName}</strong> will receive full Administrator privileges, including reviewing issue reports, assigning pickups, managing roles, promoting or revoking other administrators, and viewing the Admin Activity Log. They will be notified immediately.
                </p>
              ) : (
                <p className="text-xs text-[#991B1B] leading-relaxed">
                  <strong>{confirmAction.target.displayName}</strong> will immediately lose access to the Admin Console and all administrative permissions.
                  {confirmAction.target.uid === user?.uid
                    ? ' You are removing your own Administrator access. You will be redirected out of the Admin Console immediately.'
                    : ' Their other assigned roles (Citizen, Collector, Recycling Centre) will be preserved.'}
                </p>
              )}
            </div>

            <div className="px-6 py-4 border-t border-[#DCE4DE] bg-[#F6F8F6] flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={processing}
                onClick={() => setConfirmAction(null)}
                className="min-h-[40px] px-4 py-2 text-xs font-semibold text-[#132219] bg-white border border-[#DCE4DE] hover:bg-[#EDF2EE] rounded-lg cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={processing}
                onClick={() =>
                  void (confirmAction.type === 'promote'
                    ? executePromote(confirmAction.target)
                    : executeRevoke(confirmAction.target))
                }
                className={`min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer disabled:opacity-50 ${
                  confirmAction.type === 'promote'
                    ? 'bg-[#14532D] hover:bg-[#0F3F22]'
                    : 'bg-[#991B1B] hover:bg-[#7F1D1D]'
                }`}
              >
                {processing && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                <span>
                  {confirmAction.type === 'promote' ? 'Confirm Make Admin' : 'Confirm Revoke'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
