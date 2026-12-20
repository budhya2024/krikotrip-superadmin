import React, { useState } from 'react';
import { AlertCircle, Plus, RefreshCw, Trash2, UserCheck, UserX, Users } from 'lucide-react';
import { toast } from 'sonner';
import {
  useInviteVendorMemberMutation,
  useReinviteVendorMemberMutation,
  useRemoveVendorMemberMutation,
  useUpdateVendorMemberMutation,
  useVendorMembersQuery,
  type AdminVendorDetail,
  type VendorMemberInvite,
  type VendorMemberItem,
  type VendorMemberStatus,
  type VendorPortalRole,
} from '../../api/vendors';
import { toUserMessage } from '../../lib/api-error';
import { formatRelative } from '../../lib/format';
import { isPortalReady, PORTAL_ROLE_DESCRIPTIONS, PORTAL_ROLE_LABELS, PORTAL_ROLES } from '../../lib/vendor-portal';
import { DeleteConfirmModal } from '../common/DeleteConfirmModal';
import { PortalInviteResult } from './PortalInviteResult';

interface VendorMembersSectionProps {
  vendor: AdminVendorDetail;
}

interface SharedInviteLink {
  memberName: string;
  email: string;
  url: string;
  emailSent: boolean;
}

const NOT_READY_HINT = 'Give portal login above first, then you can invite people.';

const MEMBER_STATUS_BADGES: Record<VendorMemberStatus, { label: string; className: string }> = {
  active: {
    label: 'Active',
    className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  },
  invited: {
    label: 'Invited',
    className: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  },
  disabled: {
    label: 'Disabled',
    className: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-400',
  },
};

const inputClassName =
  'w-full px-2.5 py-1.5 rounded-[4px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white';

const toSharedLink = (result: VendorMemberInvite): SharedInviteLink => ({
  memberName: result.member.name,
  email: result.member.email,
  url: result.inviteUrl,
  emailSent: result.emailSent,
});

export const VendorMembersSection: React.FC<VendorMembersSectionProps> = ({ vendor }) => {
  const membersQuery = useVendorMembersQuery(vendor.id);
  const inviteMutation = useInviteVendorMemberMutation();
  const reinviteMutation = useReinviteVendorMemberMutation();
  const updateMutation = useUpdateVendorMemberMutation();
  const removeMutation = useRemoveVendorMemberMutation();

  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<VendorPortalRole>('staff');
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [sharedLink, setSharedLink] = useState<SharedInviteLink | null>(null);
  const [memberToRemove, setMemberToRemove] = useState<VendorMemberItem | null>(null);

  const members = membersQuery.data ?? [];
  const ready = isPortalReady(vendor);

  const resetInviteForm = () => {
    setIsInviteOpen(false);
    setInviteName('');
    setInviteEmail('');
    setInviteRole('staff');
    setInviteError(null);
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteError(null);
    try {
      const result = await inviteMutation.mutateAsync({
        vendorId: vendor.id,
        input: { name: inviteName.trim(), email: inviteEmail.trim(), role: inviteRole },
      });
      setSharedLink(toSharedLink(result));
      resetInviteForm();
    } catch (error: unknown) {
      setInviteError(toUserMessage(error));
    }
  };

  const handleReinvite = async (member: VendorMemberItem) => {
    try {
      const result = await reinviteMutation.mutateAsync({ vendorId: vendor.id, memberId: member.id });
      setSharedLink(toSharedLink(result));
    } catch (error: unknown) {
      toast.error(toUserMessage(error));
    }
  };

  const handleUpdate = async (
    member: VendorMemberItem,
    input: { role?: VendorPortalRole; status?: 'active' | 'disabled' },
  ) => {
    try {
      const updated = await updateMutation.mutateAsync({ vendorId: vendor.id, memberId: member.id, input });
      toast.success(
        updated.status === 'invited' && input.status === 'active'
          ? `${member.name} has not joined yet. Use Send invite to give them a new link.`
          : `${member.name} updated`,
      );
    } catch (error: unknown) {
      toast.error(toUserMessage(error));
    }
  };

  const handleRemove = async (member: VendorMemberItem) => {
    try {
      await removeMutation.mutateAsync({ vendorId: vendor.id, memberId: member.id });
      toast.success(`${member.name} removed`);
    } catch (error: unknown) {
      toast.error(toUserMessage(error));
    }
  };

  const isMutating = updateMutation.isPending || removeMutation.isPending || reinviteMutation.isPending;

  return (
    <div className="p-4 rounded-[4px] border space-y-3 bg-slate-50 border-slate-200 dark:bg-slate-800/40 dark:border-slate-700">
      <div className="flex items-center justify-between pb-1 border-b border-slate-200 dark:border-slate-700">
        <h4 className="font-semibold text-xs uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5" />
          Staff & Portal Members ({members.length})
        </h4>
        {!isInviteOpen && (
          <button
            type="button"
            onClick={() => setIsInviteOpen(true)}
            disabled={!ready}
            title={ready ? undefined : NOT_READY_HINT}
            className="px-2.5 py-1 text-xs font-semibold rounded-[4px] bg-blue-600 text-white hover:bg-blue-700 flex items-center gap-1 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus className="w-3.5 h-3.5" />
            Invite member
          </button>
        )}
      </div>

      {!ready && <p className="text-xs text-slate-500">{NOT_READY_HINT}</p>}

      {sharedLink && (
        <PortalInviteResult
          name={sharedLink.memberName}
          email={sharedLink.email}
          inviteUrl={sharedLink.url}
          emailSent={sharedLink.emailSent}
          onDismiss={() => setSharedLink(null)}
        />
      )}

      {isInviteOpen && (
        <form
          onSubmit={handleInvite}
          className="p-3 rounded-[4px] border space-y-3 bg-white border-slate-200 dark:bg-slate-800 dark:border-slate-700 text-xs"
        >
          {inviteError && (
            <div className="p-2 rounded-[4px] bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {inviteError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Name *</label>
              <input
                type="text"
                required
                maxLength={150}
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
                className={inputClassName}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Email *</label>
              <input
                type="email"
                required
                maxLength={254}
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                className={inputClassName}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Role</label>
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(PORTAL_ROLES.find((role) => role === e.target.value) ?? 'staff')}
                className={inputClassName}
              >
                {PORTAL_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {PORTAL_ROLE_LABELS[role]}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <p className="text-[11px] text-slate-500">
            <strong>{PORTAL_ROLE_LABELS[inviteRole]}:</strong> {PORTAL_ROLE_DESCRIPTIONS[inviteRole]}
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={resetInviteForm}
              className="px-3 py-1.5 font-semibold rounded-[4px] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={inviteMutation.isPending}
              className="px-4 py-1.5 font-semibold rounded-[4px] bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
            >
              {inviteMutation.isPending ? 'Inviting...' : 'Send invite'}
            </button>
          </div>
        </form>
      )}

      {membersQuery.isLoading ? (
        <p className="text-xs text-slate-400">Loading members...</p>
      ) : members.length ? (
        <div className="divide-y divide-slate-200 dark:divide-slate-700 text-xs">
          {members.map((member) => {
            const statusBadge = MEMBER_STATUS_BADGES[member.status];
            return (
              <div key={member.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                    <span className="truncate">{member.name}</span>
                    <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-[4px] ${statusBadge.className}`}>
                      {statusBadge.label}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">{member.email}</div>
                  <div className="text-[10px] text-slate-400">
                    {member.invitePending && member.inviteExpiresAt
                      ? `Invite expires ${formatRelative(member.inviteExpiresAt)}`
                      : member.lastSeenAt
                        ? `Last seen ${formatRelative(member.lastSeenAt)}`
                        : 'Never signed in'}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <select
                    value={member.role}
                    disabled={isMutating}
                    title={PORTAL_ROLE_DESCRIPTIONS[member.role]}
                    onChange={(e) => {
                      const role = PORTAL_ROLES.find((option) => option === e.target.value);
                      if (role && role !== member.role) handleUpdate(member, { role });
                    }}
                    className="px-2 py-1 rounded-[4px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-semibold"
                  >
                    {PORTAL_ROLES.map((role) => (
                      <option key={role} value={role} title={PORTAL_ROLE_DESCRIPTIONS[role]}>
                        {PORTAL_ROLE_LABELS[role]}
                      </option>
                    ))}
                  </select>
                  {member.status === 'invited' && (
                    <button
                      type="button"
                      disabled={isMutating || !ready}
                      onClick={() => handleReinvite(member)}
                      className="px-2 py-1 rounded-[4px] border border-blue-200 dark:border-blue-900 text-blue-700 dark:text-blue-300 text-[11px] font-semibold flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                      title={ready ? 'Creates a new link. Any older link stops working.' : NOT_READY_HINT}
                    >
                      <RefreshCw className="w-3 h-3" />
                      {member.invitePending ? 'Resend invite' : 'Send invite'}
                    </button>
                  )}
                  {member.status === 'disabled' ? (
                    <button
                      type="button"
                      disabled={isMutating}
                      onClick={() => handleUpdate(member, { status: 'active' })}
                      className="px-2 py-1 rounded-[4px] border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                    >
                      <UserCheck className="w-3 h-3" />
                      Enable
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isMutating}
                      onClick={() => handleUpdate(member, { status: 'disabled' })}
                      className="px-2 py-1 rounded-[4px] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-[11px] font-semibold flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                    >
                      <UserX className="w-3 h-3" />
                      Disable
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isMutating}
                    onClick={() => setMemberToRemove(member)}
                    className="p-1 rounded-[4px] text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-50 cursor-pointer"
                    title="Remove member"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="text-xs text-slate-400">No members registered yet.</p>
      )}

      <DeleteConfirmModal
        isOpen={memberToRemove !== null}
        onClose={() => setMemberToRemove(null)}
        onConfirm={() => {
          if (memberToRemove) handleRemove(memberToRemove);
        }}
        title="Remove member"
        itemName={memberToRemove?.name}
        itemType="Member"
        warningMessage="They lose access to the vendor portal immediately."
      />
    </div>
  );
};
