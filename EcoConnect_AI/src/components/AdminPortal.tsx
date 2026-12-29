import { useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  CheckCircle2,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  clampStr,
  formatFirestoreDate,
  RECYCLABLE_MATERIALS,
  REPORT_CATEGORIES,
} from '../lib/constants';
import type {
  CollectionRequest,
  CommunityReport,
  ReportStatus,
  RequestStatus,
  RoleRequest,
  UserProfile,
  UserRole,
} from '../types';
import { useAuth } from './AuthContext';
import { ManageAdminsPanel } from './ManageAdminsPanel';
import { ReportPhotoModal } from './ReportPhotoModal';

export function AdminPortal() {
  const { user, profile, isAdmin } = useAuth();
  const [tab, setTab] = useState<'reports' | 'pickups' | 'roles' | 'admins' | 'centres'>('reports');
  const [reports, setReports] = useState<CommunityReport[]>([]);
  const [reportFilter, setReportFilter] = useState<'all' | ReportStatus>('all');
  const [reportCategoryFilter, setReportCategoryFilter] = useState('all');
  const [reportSearch, setReportSearch] = useState('');
  const [viewingReport, setViewingReport] = useState<CommunityReport | null>(null);
  const [pickups, setPickups] = useState<CollectionRequest[]>([]);
  const [pickupAssignee, setPickupAssignee] = useState<Record<string, string>>({});
  const [pickupStatus, setPickupStatus] = useState<Record<string, RequestStatus>>({});
  const [pickupNotes, setPickupNotes] = useState<Record<string, string>>({});
  const [roleRequests, setRoleRequests] = useState<RoleRequest[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [reportNotes, setReportNotes] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  // Add verified centre form
  const [centreName, setCentreName] = useState('');
  const [centreAddress, setCentreAddress] = useState('');
  const [centreDistrict, setCentreDistrict] = useState('');
  const [centrePhone, setCentrePhone] = useState('');
  const [centreHours, setCentreHours] = useState('');
  const [centreMaterials, setCentreMaterials] = useState<string[]>(['PET Plastic', 'Cardboard']);
  const [centreAcceptsPickup, setCentreAcceptsPickup] = useState(true);
  const [centreNotes, setCentreNotes] = useState('');
  const [centreVerified, setCentreVerified] = useState(true);

  const loadAll = async () => {
    if (!user || !isAdmin) return;
    setLoading(true);
    try {
      const [pickupSnap, roleReqSnap, usersSnap] = await Promise.all([
        getDocs(query(collection(db, 'collection_requests'), limit(100))),
        getDocs(query(collection(db, 'role_requests'), limit(40))),
        getDocs(query(collection(db, 'users'), limit(60))),
      ]);

      const pickupRows = pickupSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CollectionRequest, 'id'>),
      }));
      pickupRows.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
      setPickups(pickupRows);
      const assigneeInit: Record<string, string> = {};
      const statusInit: Record<string, RequestStatus> = {};
      const pNotesInit: Record<string, string> = {};
      pickupRows.forEach((p) => {
        assigneeInit[p.id] = p.collectorId || '';
        statusInit[p.id] = p.status;
        pNotesInit[p.id] = p.collectorNote || '';
      });
      setPickupAssignee(assigneeInit);
      setPickupStatus(statusInit);
      setPickupNotes(pNotesInit);

      setRoleRequests(
        roleReqSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RoleRequest, 'id'>) })),
      );
      setUsers(usersSnap.docs.map((d) => d.data() as UserProfile));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'admin_portal');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, [user?.uid, isAdmin]);

  // Real-time stream for community issue reports in admin view
  useEffect(() => {
    if (!user || !isAdmin) return;
    const q = query(collection(db, 'community_reports'), limit(100));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const repRows = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CommunityReport, 'id'>),
        }));
        repRows.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setReports(repRows);
        setReportNotes((prev) => {
          const next = { ...prev };
          repRows.forEach((r) => {
            if (next[r.id] === undefined) {
              next[r.id] = r.adminNotes || '';
            }
          });
          return next;
        });
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'community_reports');
      },
    );
    return unsubscribe;
  }, [user?.uid, isAdmin]);

  const handleAssignPickup = async (req: CollectionRequest) => {
    const selectedUid = pickupAssignee[req.id] || '';
    const selectedUser = users.find((u) => u.uid === selectedUid);
    const chosenStatus = pickupStatus[req.id] || req.status;
    const nextStatus: RequestStatus =
      chosenStatus === 'pending' && selectedUid ? 'assigned' : chosenStatus;

    setSavingId(req.id);
    setNotice(null);
    setError(null);
    try {
      await updateDoc(doc(db, 'collection_requests', req.id), {
        collectorId: selectedUid,
        collectorName: selectedUid ? clampStr(selectedUser?.displayName || 'Assigned Collector', 100) : '',
        status: nextStatus,
        collectorNote: clampStr(pickupNotes[req.id] || '', 400),
        updatedAt: serverTimestamp(),
      });
      setNotice(
        selectedUid
          ? `Assigned pickup to ${selectedUser?.displayName || 'collector'} (${nextStatus.replace('_', ' ')}).`
          : `Pickup updated (${nextStatus.replace('_', ' ')}).`,
      );
      await loadAll();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `collection_requests/${req.id}`);
    } finally {
      setSavingId(null);
    }
  };

  const handleUpdateReport = async (rep: CommunityReport, status: ReportStatus, noteOnly = false) => {
    const cleanedNote = clampStr(reportNotes[rep.id] || '', 400);
    setSavingId(rep.id);
    setNotice(null);
    setError(null);
    try {
      await updateDoc(doc(db, 'community_reports', rep.id), {
        status,
        adminNotes: cleanedNote,
        updatedAt: serverTimestamp(),
      });
      setReportNotes((prev) => ({ ...prev, [rep.id]: cleanedNote }));
      setNotice(noteOnly ? 'Resolution note saved.' : `Report updated to ${status}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `community_reports/${rep.id}`);
    } finally {
      setSavingId(null);
    }
  };

  const getEffectiveRoles = (u: UserProfile): UserRole[] => {
    const allowed = new Set<UserRole>(['citizen']);
    if (Array.isArray(u.authorizedRoles) && u.authorizedRoles.length > 0) {
      for (const r of u.authorizedRoles) {
        if (r === 'citizen' || r === 'collector' || r === 'recycler' || r === 'admin') {
          allowed.add(r);
        }
      }
    } else if (u.role === 'collector' || u.role === 'recycler' || u.role === 'admin') {
      allowed.add(u.role);
    }
    return (['citizen', 'collector', 'recycler', 'admin'] as UserRole[]).filter((r) =>
      allowed.has(r),
    );
  };

  const [roleDrafts, setRoleDrafts] = useState<Record<string, UserRole[]>>({});

  useEffect(() => {
    setRoleDrafts((prev) => {
      const next = { ...prev };
      for (const u of users) {
        if (!next[u.uid]) {
          next[u.uid] = getEffectiveRoles(u);
        }
      }
      return next;
    });
  }, [users]);

  const handleToggleDraftRole = (u: UserProfile, role: 'collector' | 'recycler') => {
    setRoleDrafts((prev) => {
      const current = prev[u.uid] ?? getEffectiveRoles(u);
      const exists = current.includes(role);
      const updated = exists
        ? current.filter((r) => r !== role)
        : (['citizen', 'collector', 'recycler', 'admin'] as UserRole[]).filter(
            (r) => r === role || current.includes(r),
          );
      return { ...prev, [u.uid]: updated };
    });
  };

  const handleRoleRequestDecision = async (req: RoleRequest, approve: boolean) => {
    setSavingId(req.id);
    setNotice(null);
    setError(null);
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'role_requests', req.id), {
        status: approve ? 'approved' : 'declined',
        updatedAt: serverTimestamp(),
      });
      if (approve) {
        const actorName = clampStr(profile?.displayName || user?.displayName || 'Administrator', 100);
        const target = users.find((u) => u.uid === req.userId);
        const existingRoles = target ? getEffectiveRoles(target) : (['citizen'] as UserRole[]);
        const nextAuthorized = (['citizen', 'collector', 'recycler', 'admin'] as UserRole[]).filter(
          (r) => r === 'citizen' || r === req.requestedRole || existingRoles.includes(r),
        );
        batch.update(doc(db, 'users', req.userId), {
          authorizedRoles: nextAuthorized,
          updatedAt: serverTimestamp(),
        });
        if (user) {
          batch.set(doc(collection(db, 'notifications')), {
            userId: req.userId,
            type: 'roles_updated',
            title: `${req.requestedRole === 'collector' ? 'Waste Collector' : 'Recycling Centre'} Access Approved`,
            message: `${actorName} approved your request. Open Switch Role to use your new dashboard.`,
            read: false,
            actorName,
            createdAt: serverTimestamp(),
          });
          batch.set(doc(collection(db, 'admin_activity_logs')), {
            actorUid: user.uid,
            actorName,
            targetUid: req.userId,
            targetName: clampStr(req.userName, 100) || 'User',
            targetEmail: clampStr((target?.email || '').toLowerCase(), 160),
            action: 'update_roles',
            details: clampStr(
              `Approved ${req.requestedRole} role request (authorized roles: ${nextAuthorized.join(', ')}).`,
              400,
            ),
            createdAt: serverTimestamp(),
          });
        }
      }
      await batch.commit();
      setNotice(
        approve
          ? `Approved ${req.requestedRole} access for ${req.userName}. They can now switch roles from their profile menu.`
          : 'Request declined.',
      );
      setRoleDrafts((prev) => {
        const next = { ...prev };
        delete next[req.userId];
        return next;
      });
      await loadAll();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `role_requests/${req.id}`);
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveAuthorizedRoles = async (target: UserProfile) => {
    if (!user) return;
    const draft = roleDrafts[target.uid] ?? getEffectiveRoles(target);
    const hasAdminTag =
      target.role === 'admin' ||
      (Array.isArray(target.authorizedRoles) && target.authorizedRoles.includes('admin'));
    const nextAuthorized = (['citizen', 'collector', 'recycler', 'admin'] as UserRole[]).filter(
      (r) =>
        r === 'citizen' ||
        ((r === 'collector' || r === 'recycler') && draft.includes(r)) ||
        (r === 'admin' && hasAdminTag),
    );
    const nextActiveRole: UserRole = nextAuthorized.includes(target.role)
      ? target.role
      : 'citizen';

    setSavingId(target.uid);
    setNotice(null);
    setError(null);
    try {
      const actorName = clampStr(profile?.displayName || user.displayName || 'Administrator', 100);
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', target.uid), {
        authorizedRoles: nextAuthorized,
        role: nextActiveRole,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(collection(db, 'notifications')), {
        userId: target.uid,
        type: 'roles_updated',
        title: 'Account Roles Updated',
        message: `${actorName} updated your authorized EcoConnect AI roles to: ${nextAuthorized.join(', ')}.`,
        read: false,
        actorName,
        createdAt: serverTimestamp(),
      });
      batch.set(doc(collection(db, 'admin_activity_logs')), {
        actorUid: user.uid,
        actorName,
        targetUid: target.uid,
        targetName: clampStr(target.displayName, 100) || 'User',
        targetEmail: clampStr((target.email || '').toLowerCase(), 160),
        action: 'update_roles',
        details: clampStr(
          `Updated authorized roles to: ${nextAuthorized.join(', ')}.`,
          400,
        ),
        createdAt: serverTimestamp(),
      });
      await batch.commit();
      setNotice(
        `Saved authorized roles for ${target.displayName} (${nextAuthorized.join(', ')}).`,
      );
      await loadAll();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${target.uid}`);
    } finally {
      setSavingId(null);
    }
  };

  const handleAddCentre = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    setNotice(null);
    if (centreMaterials.length === 0) {
      setError('Select at least one accepted material.');
      return;
    }
    setSavingId('new-centre');
    try {
      await addDoc(collection(db, 'recycling_centres'), {
        name: clampStr(centreName, 120),
        address: clampStr(centreAddress, 220),
        district: clampStr(centreDistrict, 80),
        materialsAccepted: centreMaterials.slice(0, 10),
        phone: clampStr(centrePhone, 40),
        hours: clampStr(centreHours, 120),
        acceptsPickup: centreAcceptsPickup,
        isSampleData: !centreVerified,
        verificationStatus: centreVerified ? 'verified' : 'sample',
        ownerId: user.uid,
        notes: clampStr(centreNotes, 400),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setNotice('Recycling centre saved to the directory.');
      setCentreName('');
      setCentreAddress('');
      setCentreDistrict('');
      setCentrePhone('');
      setCentreHours('');
      setCentreNotes('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'recycling_centres');
    } finally {
      setSavingId(null);
    }
  };

  if (!isAdmin) {
    return (
      <div className="bg-white border border-[#DCE4DE] rounded-xl p-10 text-center">
        <ShieldCheck className="w-8 h-8 text-[#7B8E82] mx-auto mb-3" />
        <h1 className="text-lg font-bold text-[#132219] mb-1">Administrator access required</h1>
        <p className="text-sm text-[#4A5D52]">
          Only verified community administrators can review reports, manage roles, or publish verified facilities.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#047857] mb-1">Administrator Console</p>
          <h1 className="text-2xl font-bold tracking-tight text-[#132219]">
            Community Oversight & Roles
          </h1>
          <p className="text-sm text-[#4A5D52] mt-1">
            Review citizen issue reports, assign collector/recycler roles, and publish verified facilities.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EDF2EE] rounded-lg overflow-x-auto">
          {([
            { key: 'reports', label: `Reports (${reports.length})` },
            { key: 'pickups', label: `Pickups (${pickups.length})` },
            { key: 'roles', label: `Users & Roles (${users.length})` },
            { key: 'admins', label: 'Manage Administrators' },
            { key: 'centres', label: 'Add Facility' },
          ] as const).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                tab === t.key ? 'bg-white text-[#14532D] shadow-sm' : 'text-[#4A5D52]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <div className="bg-[#E6F4EE] border border-[#B6DFCD] text-[#065F46] px-4 py-3 rounded-lg text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-[#DCE4DE] rounded-xl p-10 text-center text-sm text-[#4A5D52]">
          Loading administrator console...
        </div>
      ) : tab === 'reports' ? (
        (() => {
          const reportKpis = {
            open: reports.filter((r) => r.status === 'open').length,
            reviewing: reports.filter((r) => r.status === 'reviewing').length,
            resolved: reports.filter((r) => r.status === 'resolved').length,
            dismissed: reports.filter((r) => r.status === 'dismissed').length,
          };
          const rq = reportSearch.trim().toLowerCase();
          const filteredReports = reports.filter((r) => {
            if (reportFilter !== 'all' && r.status !== reportFilter) return false;
            if (reportCategoryFilter !== 'all' && r.category !== reportCategoryFilter) return false;
            if (!rq) return true;
            return (
              r.reporterName.toLowerCase().includes(rq) ||
              r.location.toLowerCase().includes(rq) ||
              r.description.toLowerCase().includes(rq)
            );
          });

          return (
            <div className="space-y-4">
              {/* Report KPI Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-[#DCE4DE] rounded-xl p-4">
                  <p className="text-xs font-medium text-[#4A5D52]">Open</p>
                  <p className="text-2xl font-bold text-[#92400E] mt-1 tabular-nums">{reportKpis.open}</p>
                </div>
                <div className="bg-white border border-[#DCE4DE] rounded-xl p-4">
                  <p className="text-xs font-medium text-[#4A5D52]">Under Review</p>
                  <p className="text-2xl font-bold text-[#1E40AF] mt-1 tabular-nums">{reportKpis.reviewing}</p>
                </div>
                <div className="bg-white border border-[#DCE4DE] rounded-xl p-4">
                  <p className="text-xs font-medium text-[#4A5D52]">Resolved</p>
                  <p className="text-2xl font-bold text-[#065F46] mt-1 tabular-nums">{reportKpis.resolved}</p>
                </div>
                <div className="bg-white border border-[#DCE4DE] rounded-xl p-4">
                  <p className="text-xs font-medium text-[#4A5D52]">Dismissed</p>
                  <p className="text-2xl font-bold text-[#64748B] mt-1 tabular-nums">{reportKpis.dismissed}</p>
                </div>
              </div>

              {/* Filters */}
              <div className="bg-white border border-[#DCE4DE] rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-1 p-1 bg-[#EDF2EE] rounded-lg overflow-x-auto">
                  {(['all', 'open', 'reviewing', 'resolved', 'dismissed'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setReportFilter(st)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md capitalize cursor-pointer whitespace-nowrap ${
                        reportFilter === st
                          ? 'bg-white text-[#14532D] shadow-sm'
                          : 'text-[#4A5D52] hover:text-[#132219]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  <div className="md:col-span-8 relative">
                    <Search className="w-4 h-4 text-[#7B8E82] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={reportSearch}
                      onChange={(e) => setReportSearch(e.target.value)}
                      placeholder="Search by reporter, location, or description..."
                      className="w-full pl-9 pr-3.5 py-2 text-sm bg-[#F6F8F6] border border-[#DCE4DE] rounded-lg"
                    />
                  </div>
                  <div className="md:col-span-4">
                    <select
                      aria-label="Filter reports by category"
                      value={reportCategoryFilter}
                      onChange={(e) => setReportCategoryFilter(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-[#F6F8F6] border border-[#DCE4DE] rounded-lg"
                    >
                      <option value="all">All categories</option>
                      {REPORT_CATEGORIES.map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-[#DCE4DE] rounded-xl divide-y divide-[#DCE4DE]">
                {filteredReports.length === 0 ? (
                  <div className="p-10 text-center text-sm text-[#4A5D52]">
                    {reports.length === 0
                      ? 'No community issue reports submitted yet.'
                      : 'No reports match your current filters.'}
                  </div>
                ) : (
                  filteredReports.map((rep) => {
                    const catLabel =
                      REPORT_CATEGORIES.find((c) => c.value === rep.category)?.label || rep.category;
                    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(rep.location)}`;
                    return (
                      <div key={rep.id} className="p-6 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1 max-w-2xl">
                            <p className="text-xs text-[#4A5D52]">
                              <strong className="text-[#132219]">{catLabel}</strong> · Reported by{' '}
                              {rep.reporterName} · {formatFirestoreDate(rep.createdAt)}
                            </p>
                            <p className="inline-flex items-center gap-1 text-xs text-[#4A5D52]">
                              <MapPin className="w-3.5 h-3.5 text-[#14532D] shrink-0" />
                              <span>{rep.location}</span>
                              <a
                                href={mapsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-0.5 text-[#14532D] font-semibold hover:underline ml-1"
                              >
                                Maps
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </p>
                            <p className="text-sm text-[#132219] leading-relaxed">{rep.description}</p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {rep.hasPhotoAttached && (
                              <button
                                type="button"
                                onClick={() => setViewingReport(rep)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#14532D] bg-[#E6F4EE] border border-[#B6DFCD] hover:bg-[#D1EBDD] rounded-lg cursor-pointer"
                              >
                                <ImageIcon className="w-3.5 h-3.5" />
                                View Photo
                              </button>
                            )}
                            <span className="text-xs font-semibold capitalize text-[#14532D]">
                              {rep.status}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2">
                          <div className="flex flex-1 gap-2">
                            <input
                              type="text"
                              maxLength={400}
                              value={reportNotes[rep.id] ?? ''}
                              onChange={(e) =>
                                setReportNotes((prev) => ({ ...prev, [rep.id]: e.target.value }))
                              }
                              placeholder="Add resolution note for citizen..."
                              className="flex-1 px-3 py-2 text-xs bg-[#F6F8F6] border border-[#DCE4DE] rounded-lg"
                            />
                            {(reportNotes[rep.id] ?? '') !== (rep.adminNotes ?? '') && (
                              <button
                                type="button"
                                disabled={savingId === rep.id}
                                onClick={() => void handleUpdateReport(rep, rep.status, true)}
                                className="px-3 py-2 text-xs font-semibold text-[#14532D] bg-[#E6F4EE] border border-[#B6DFCD] hover:bg-[#D1EBDD] rounded-lg cursor-pointer whitespace-nowrap disabled:opacity-50"
                              >
                                {savingId === rep.id ? 'Saving...' : 'Save Note'}
                              </button>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            {(['open', 'reviewing', 'resolved', 'dismissed'] as const).map((status) => (
                              <button
                                key={status}
                                type="button"
                                disabled={savingId === rep.id}
                                onClick={() => void handleUpdateReport(rep, status)}
                                className={`px-3 py-2 text-xs font-semibold capitalize border rounded-lg cursor-pointer disabled:opacity-50 ${
                                  rep.status === status
                                    ? 'bg-[#14532D] text-white border-[#14532D]'
                                    : 'bg-white text-[#132219] border-[#DCE4DE] hover:bg-[#EDF2EE]'
                                }`}
                              >
                                {status === 'open' ? 'Reopen' : status}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })()
      ) : tab === 'pickups' ? (
        <div className="bg-white border border-[#DCE4DE] rounded-xl divide-y divide-[#DCE4DE]">
          {pickups.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#4A5D52]">
              No citizen collection requests submitted yet.
            </div>
          ) : (
            pickups.map((req) => {
              const eligibleCollectors = users.filter(
                (u) =>
                  u.authorizedRoles?.includes('collector') ||
                  u.role === 'collector' ||
                  u.role === 'admin',
              );
              return (
                <div key={req.id} className="p-6 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-[#4A5D52]">
                        {req.citizenName} · Preferred {req.preferredDate} · Requested {formatFirestoreDate(req.createdAt)}
                      </p>
                      <h3 className="text-sm font-bold text-[#132219] mt-0.5">
                        {req.materials.join(', ')} ({req.quantityKg.toFixed(1)} kg est.)
                      </h3>
                      <p className="text-xs text-[#4A5D52]">
                        {req.location}
                        {req.centreName ? ` · ${req.centreName}` : ''}
                      </p>
                    </div>
                    <span className="text-xs font-semibold capitalize text-[#14532D]">
                      {req.status.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                    <div className="md:col-span-3">
                      <select
                        aria-label={`Assign collector for ${req.citizenName}`}
                        value={pickupAssignee[req.id] ?? ''}
                        onChange={(e) =>
                          setPickupAssignee((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-xs bg-[#F6F8F6] border border-[#DCE4DE] rounded-lg"
                      >
                        <option value="">Unassigned</option>
                        {eligibleCollectors.map((c) => (
                          <option key={c.uid} value={c.uid}>
                            {c.displayName} ({c.role})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="md:col-span-2">
                      <select
                        aria-label={`Status for ${req.citizenName}`}
                        value={pickupStatus[req.id] ?? req.status}
                        onChange={(e) =>
                          setPickupStatus((prev) => ({
                            ...prev,
                            [req.id]: e.target.value as RequestStatus,
                          }))
                        }
                        className="w-full px-3 py-2 text-xs bg-[#F6F8F6] border border-[#DCE4DE] rounded-lg"
                      >
                        <option value="pending">Pending</option>
                        <option value="assigned">Assigned</option>
                        <option value="in_transit">In transit</option>
                        <option value="collected">Collected</option>
                        <option value="verified">Verified</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>
                    <div className="md:col-span-5">
                      <input
                        type="text"
                        maxLength={400}
                        value={pickupNotes[req.id] ?? ''}
                        onChange={(e) =>
                          setPickupNotes((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                        placeholder="Dispatch note..."
                        className="w-full px-3 py-2 text-xs bg-[#F6F8F6] border border-[#DCE4DE] rounded-lg"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <button
                        type="button"
                        disabled={savingId === req.id}
                        onClick={() => void handleAssignPickup(req)}
                        className="w-full px-3 py-2 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg cursor-pointer disabled:opacity-50"
                      >
                        {savingId === req.id ? 'Saving...' : 'Save'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : tab === 'roles' ? (
        <div className="space-y-6">
          {roleRequests.filter((r) => r.status === 'pending').length > 0 && (
            <section className="bg-white border border-[#DCE4DE] rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[#DCE4DE]">
                <h2 className="text-sm font-bold text-[#132219]">Pending Role Requests</h2>
              </div>
              <div className="divide-y divide-[#DCE4DE]">
                {roleRequests
                  .filter((r) => r.status === 'pending')
                  .map((req) => (
                    <div key={req.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-bold text-[#132219]">
                          {req.userName} requested <span className="capitalize">{req.requestedRole}</span>
                        </p>
                        <p className="text-xs text-[#4A5D52]">
                          {req.organizationName} {req.note ? `· ${req.note}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={savingId === req.id}
                          onClick={() => void handleRoleRequestDecision(req, true)}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-[#14532D] rounded-lg cursor-pointer"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={savingId === req.id}
                          onClick={() => void handleRoleRequestDecision(req, false)}
                          className="px-3 py-1.5 text-xs font-semibold text-[#991B1B] bg-[#FEE2E2] rounded-lg cursor-pointer"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </section>
          )}

          <section className="bg-white border border-[#DCE4DE] rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#DCE4DE] space-y-1">
              <h2 className="text-sm font-bold text-[#132219]">Registered Users & Authorized Roles</h2>
              <p className="text-xs text-[#4A5D52]">
                Grant one or more operational roles per account so users can switch dashboards securely without signing out. To promote or revoke Administrators, open the{' '}
                <button
                  type="button"
                  onClick={() => setTab('admins')}
                  className="font-semibold text-[#14532D] underline cursor-pointer"
                >
                  Manage Administrators
                </button>{' '}
                tab.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F6F8F6] text-xs font-semibold text-[#4A5D52] border-b border-[#DCE4DE]">
                  <tr>
                    <th className="px-6 py-3">User</th>
                    <th className="px-6 py-3">Active Role</th>
                    <th className="px-6 py-3">Authorized Roles</th>
                    <th className="px-6 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE4DE]">
                  {users.map((u) => {
                    const effective = getEffectiveRoles(u);
                    const draft = roleDrafts[u.uid] ?? effective;
                    const isLegacy =
                      !Array.isArray(u.authorizedRoles) &&
                      (u.role === 'collector' || u.role === 'recycler');
                    const isDirty =
                      isLegacy ||
                      draft.includes('collector') !== effective.includes('collector') ||
                      draft.includes('recycler') !== effective.includes('recycler');
                    const hasAdminFlag =
                      u.role === 'admin' ||
                      (Array.isArray(u.authorizedRoles) && u.authorizedRoles.includes('admin'));

                    return (
                      <tr key={u.uid}>
                        <td className="px-6 py-3">
                          <p className="font-medium text-[#132219]">{u.displayName}</p>
                          <p className="text-xs text-[#4A5D52]">{u.neighborhood || '—'}</p>
                        </td>
                        <td className="px-6 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-semibold capitalize bg-[#E6F4EE] text-[#14532D] border border-[#B6DFCD] rounded-md">
                              {u.role}
                            </span>
                            {isLegacy && (
                              <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-medium bg-[#FEF3C7] text-[#92400E] rounded-md">
                                Legacy — save to enable switch
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-3">
                          <div className="flex flex-wrap items-center gap-3 text-xs">
                            <label className="inline-flex items-center gap-1.5 text-[#4A5D52] cursor-not-allowed">
                              <input type="checkbox" checked disabled />
                              <span>Citizen</span>
                            </label>
                            <label className="inline-flex items-center gap-1.5 text-[#132219] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={draft.includes('collector')}
                                onChange={() => handleToggleDraftRole(u, 'collector')}
                              />
                              <span>Collector</span>
                            </label>
                            <label className="inline-flex items-center gap-1.5 text-[#132219] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={draft.includes('recycler')}
                                onChange={() => handleToggleDraftRole(u, 'recycler')}
                              />
                              <span>Recycling Centre</span>
                            </label>
                            {hasAdminFlag && (
                              <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-semibold bg-[#14532D] text-white rounded-md">
                                Admin
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-3 text-right">
                          <button
                            type="button"
                            disabled={savingId === u.uid || !isDirty}
                            onClick={() => void handleSaveAuthorizedRoles(u)}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                          >
                            {savingId === u.uid ? 'Saving...' : 'Save Roles'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : tab === 'admins' ? (
        <ManageAdminsPanel users={users} onRefreshUsers={loadAll} />
      ) : (
        <form onSubmit={(e) => void handleAddCentre(e)} className="bg-white border border-[#DCE4DE] rounded-xl p-6 space-y-5">
          <h2 className="text-base font-bold text-[#132219]">Add Recycling Centre</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#132219] mb-1">Facility name</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={centreName}
                onChange={(e) => setCentreName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE4DE] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#132219] mb-1">District / Ward</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={centreDistrict}
                onChange={(e) => setCentreDistrict(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE4DE] rounded-lg"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-[#132219] mb-1">Street address</label>
              <input
                type="text"
                required
                minLength={4}
                maxLength={220}
                value={centreAddress}
                onChange={(e) => setCentreAddress(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE4DE] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#132219] mb-1">Contact phone</label>
              <input
                type="text"
                maxLength={40}
                value={centrePhone}
                onChange={(e) => setCentrePhone(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE4DE] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#132219] mb-1">Operating hours</label>
              <input
                type="text"
                maxLength={120}
                value={centreHours}
                onChange={(e) => setCentreHours(e.target.value)}
                placeholder="Mon–Sat · 09:00–17:00"
                className="w-full px-3 py-2 text-sm border border-[#DCE4DE] rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#132219] mb-2">Accepted materials</label>
            <div className="flex flex-wrap gap-2">
              {RECYCLABLE_MATERIALS.map((mat) => {
                const active = centreMaterials.includes(mat);
                return (
                  <button
                    key={mat}
                    type="button"
                    onClick={() =>
                      setCentreMaterials((prev) =>
                        prev.includes(mat) ? prev.filter((m) => m !== mat) : prev.length < 10 ? [...prev, mat] : prev,
                      )
                    }
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                      active ? 'bg-[#14532D] text-white border-[#14532D]' : 'bg-[#F6F8F6] text-[#4A5D52] border-[#DCE4DE]'
                    }`}
                  >
                    {mat}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm text-[#132219]">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={centreAcceptsPickup}
                onChange={(e) => setCentreAcceptsPickup(e.target.checked)}
              />
              Accepts pickup requests
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={centreVerified}
                onChange={(e) => setCentreVerified(e.target.checked)}
              />
              Mark as Verified Facility (uncheck if sample)
            </label>
          </div>

          <button
            type="submit"
            disabled={savingId === 'new-centre'}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg cursor-pointer disabled:opacity-50"
          >
            {savingId === 'new-centre' && <Loader2 className="w-4 h-4 animate-spin" />}
            Save Facility
          </button>
        </form>
      )}

      <ReportPhotoModal report={viewingReport} onClose={() => setViewingReport(null)} />
    </div>
  );
}
