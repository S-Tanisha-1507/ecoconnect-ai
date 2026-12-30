import { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Factory,
  Loader2,
  Lock,
  ShieldCheck,
  Truck,
  User,
  X,
} from 'lucide-react';
import { useTranslations } from '../lib/i18n';
import type { UserRole } from '../types';
import { useAuth } from './AuthContext';

interface SwitchRoleModalProps {
  open: boolean;
  onClose: () => void;
  onSwitched: (role: UserRole) => void;
}

interface RoleOption {
  role: UserRole;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
}

export function SwitchRoleModal({ open, onClose, onSwitched }: SwitchRoleModalProps) {
  const {
    activeRole,
    authorizedRoles,
    hasAdminAccess,
    isLegacySingleRole,
    switchRole,
    language,
  } = useAuth();
  const t = useTranslations(language);

  const [selectedRole, setSelectedRole] = useState<UserRole>(activeRole);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setSelectedRole(activeRole);
      setError(null);
      setSubmitting(false);
    }
  }, [open, activeRole]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const baseRoles: RoleOption[] = [
    {
      role: 'citizen',
      icon: User,
      title: t.roleCitizenTitle,
      description: t.roleCitizenDesc,
    },
    {
      role: 'collector',
      icon: Truck,
      title: t.roleCollectorTitle,
      description: t.roleCollectorDesc,
    },
    {
      role: 'recycler',
      icon: Factory,
      title: t.roleRecyclerTitle,
      description: t.roleRecyclerDesc,
    },
  ];

  const allRoles: RoleOption[] = [
    ...baseRoles,
    {
      role: 'admin',
      icon: ShieldCheck,
      title: t.roleAdminTitle,
      description: t.roleAdminDesc,
    },
  ];

  // Show ONLY roles officially authorized for this account
  const roleOptions: RoleOption[] = allRoles.filter(
    (opt) => authorizedRoles.includes(opt.role) && (opt.role !== 'admin' || hasAdminAccess),
  );

  const canSelectRole = (role: UserRole) => {
    if (!authorizedRoles.includes(role)) return false;
    if (isLegacySingleRole && role === 'citizen') return false;
    return true;
  };

  const handleConfirm = async () => {
    if (!canSelectRole(selectedRole) || selectedRole === activeRole) {
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await switchRole(selectedRole);
      onSwitched(selectedRole);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to switch role.');
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDisabled =
    submitting || selectedRole === activeRole || !canSelectRole(selectedRole);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="switch-role-title"
        aria-describedby="switch-role-desc"
        className="w-full max-w-lg bg-white border border-[#DCE4DE] rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#DCE4DE] flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E6F4EE] text-[#14532D] flex items-center justify-center shrink-0">
              <ArrowLeftRight className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="switch-role-title" className="text-base font-bold text-[#132219]">
                {t.switchRoleTitle}
              </h2>
              <p id="switch-role-desc" className="text-xs text-[#4A5D52] mt-0.5 leading-relaxed">
                {t.switchRoleSubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label={t.closeMenu}
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#4A5D52] hover:bg-[#EDF2EE] cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Role List */}
        <div className="p-5 overflow-y-auto space-y-3" role="radiogroup" aria-labelledby="switch-role-title">
          {roleOptions.map((opt) => {
            const Icon = opt.icon;
            const isAuthorized = authorizedRoles.includes(opt.role);
            const isLegacyBlocked = isLegacySingleRole && opt.role === 'citizen';
            const selectable = isAuthorized && !isLegacyBlocked;
            const isCurrent = activeRole === opt.role;
            const isSelected = selectedRole === opt.role;

            return (
              <button
                key={opt.role}
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-disabled={!selectable}
                disabled={!selectable || submitting}
                onClick={() => {
                  if (selectable) {
                    setSelectedRole(opt.role);
                    setError(null);
                  }
                }}
                className={`w-full text-left p-4 rounded-xl border transition-colors flex items-start gap-3.5 ${
                  !selectable
                    ? 'bg-[#F6F8F6] border-[#DCE4DE] opacity-75 cursor-not-allowed'
                    : isSelected
                      ? 'bg-[#E6F4EE]/70 border-[#14532D] ring-1 ring-[#14532D] cursor-pointer'
                      : 'bg-white border-[#DCE4DE] hover:bg-[#F6F8F6] cursor-pointer'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                    isSelected && selectable
                      ? 'bg-[#14532D] text-white'
                      : isAuthorized
                        ? 'bg-[#E6F4EE] text-[#14532D]'
                        : 'bg-[#EDF2EE] text-[#7B8E82]'
                  }`}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#132219]">{opt.title}</span>
                    {isCurrent ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold bg-[#14532D] text-white rounded-md">
                        <Check className="w-3 h-3" aria-hidden="true" />
                        {t.activeBadge}
                      </span>
                    ) : isAuthorized && !isLegacyBlocked ? (
                      <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-semibold bg-[#E6F4EE] text-[#14532D] border border-[#B6DFCD] rounded-md">
                        {t.authorizedBadge}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium bg-[#EDF2EE] text-[#4A5D52] rounded-md">
                        <Lock className="w-3 h-3" aria-hidden="true" />
                        {t.restrictedBadge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#4A5D52] mt-1 leading-relaxed">{opt.description}</p>
                  {!isAuthorized && (
                    <p className="text-[11px] text-[#7B8E82] mt-1.5">{t.roleRequestHint}</p>
                  )}
                  {isLegacyBlocked && (
                    <p className="text-[11px] text-[#92400E] mt-1.5">{t.legacyRoleSwitchNote}</p>
                  )}
                </div>
              </button>
            );
          })}

          {error && (
            <div
              role="alert"
              className="bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] px-3.5 py-2.5 rounded-lg text-xs"
            >
              {error}
            </div>
          )}

          <p className="text-[11px] text-[#4A5D52] pt-1 flex items-start gap-1.5 leading-relaxed">
            <ShieldCheck className="w-3.5 h-3.5 text-[#14532D] shrink-0 mt-0.5" aria-hidden="true" />
            <span>{t.roleSecurityNote}</span>
          </p>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#DCE4DE] bg-[#F6F8F6] flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="min-h-[40px] px-4 py-2 text-xs font-semibold text-[#132219] bg-white border border-[#DCE4DE] hover:bg-[#EDF2EE] rounded-lg cursor-pointer disabled:opacity-50"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            onClick={() => void handleConfirm()}
            disabled={confirmDisabled}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
            <span>{submitting ? t.switchingRole : t.confirmSwitch}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
