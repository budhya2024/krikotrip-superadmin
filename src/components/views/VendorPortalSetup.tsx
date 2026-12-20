import React, { useState } from 'react';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import {
  useGiveVendorPortalLoginMutation,
  useUpdateVendorPortalAccessMutation,
  useUpdateVendorStatusMutation,
  useVendorMembersQuery,
  type AdminVendorDetail,
  type VendorOwnerInvite,
} from '../../api/vendors';
import { isPortalReady } from '../../lib/vendor-portal';
import { PortalInviteResult } from './PortalInviteResult';

interface VendorPortalSetupProps {
  vendor: AdminVendorDetail;
}

type RiskyAction = 'turn_off' | 'suspend';

const quietButton =
  'px-2.5 py-1 text-[11px] font-semibold rounded-[4px] border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer';

const whyLoginIsOff = (vendor: AdminVendorDetail): string => {
  if (vendor.status === 'pending_approval') return 'This vendor is waiting for approval, so nobody from them can sign in yet.';
  if (vendor.status === 'suspended') return 'This vendor is suspended, so nobody from them can sign in.';
  return 'Portal login is turned off, so nobody from this vendor can sign in.';
};

const riskyActionCopy = (action: RiskyAction, businessName: string) =>
  action === 'turn_off'
    ? {
        question: `Turn off portal login for ${businessName}?`,
        detail: 'Nobody from this vendor can sign in until you give portal login again. Their bookings and payments stay as they are.',
        confirm: 'Yes, turn off login',
      }
    : {
        question: `Suspend ${businessName}?`,
        detail: 'The vendor is suspended and nobody from them can sign in. You can bring them back with Give portal login.',
        confirm: 'Yes, suspend',
      };

export const VendorPortalSetup: React.FC<VendorPortalSetupProps> = ({ vendor }) => {
  const giveMutation = useGiveVendorPortalLoginMutation();
  const statusMutation = useUpdateVendorStatusMutation();
  const accessMutation = useUpdateVendorPortalAccessMutation();
  const membersQuery = useVendorMembersQuery(vendor.id);
  const [ownerInvite, setOwnerInvite] = useState<VendorOwnerInvite | null>(null);
  const [riskyAction, setRiskyAction] = useState<RiskyAction | null>(null);

  const ready = isPortalReady(vendor);
  const joinedCount = (membersQuery.data ?? []).filter((member) => member.status === 'active').length;
  const isBusy = giveMutation.isPending || statusMutation.isPending || accessMutation.isPending;

  const givePortalLogin = () =>
    giveMutation.mutate(vendor.id, {
      onSuccess: (result) => {
        setOwnerInvite(result.owner);
        toast.success(`${vendor.businessName} can now use the vendor portal`);
      },
    });

  const approveOnly = () =>
    statusMutation.mutate(
      { id: vendor.id, status: 'active' },
      { onSuccess: () => toast.success(`${vendor.businessName} approved without portal login`) },
    );

  const runRiskyAction = (action: RiskyAction) => {
    const onSuccess = () => {
      setRiskyAction(null);
      setOwnerInvite(null);
      toast.success(action === 'turn_off' ? 'Portal login turned off' : `${vendor.businessName} suspended`);
    };
    if (action === 'turn_off') {
      accessMutation.mutate({ id: vendor.id, portalAccess: false }, { onSuccess });
    } else {
      statusMutation.mutate({ id: vendor.id, status: 'suspended' }, { onSuccess });
    }
  };

  const confirmCopy = riskyAction ? riskyActionCopy(riskyAction, vendor.businessName) : null;

  return (
    <div className="p-4 rounded-[4px] border space-y-3 bg-slate-50 border-slate-200 dark:bg-slate-800/40 dark:border-slate-700">
      <div className="flex items-center justify-between gap-2">
        <h4 className="font-semibold text-xs uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
          <KeyRound className="w-3.5 h-3.5" />
          Vendor portal login
        </h4>
        <span
          className={`px-2 py-0.5 text-[11px] font-semibold rounded-[4px] ${ready
            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
            : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
        >
          {ready ? 'On' : 'Off'}
        </span>
      </div>

      {ready ? (
        <p className="text-xs text-slate-600 dark:text-slate-300">
          {joinedCount > 0
            ? `${joinedCount} ${joinedCount === 1 ? 'person has' : 'people have'} joined and can sign in. Manage them in Staff & Portal Members below.`
            : `Waiting for ${vendor.contactPerson} to open the invite link and set a password. Lost the link? Use Resend invite below.`}
        </p>
      ) : (
        <div className="space-y-2.5">
          <p className="text-xs text-slate-600 dark:text-slate-300">{whyLoginIsOff(vendor)}</p>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            <strong>Give portal login</strong> approves {vendor.businessName}, turns on their login and creates an
            invite link for {vendor.contactPerson} ({vendor.email}).
          </p>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={givePortalLogin}
              disabled={isBusy}
              className="px-3.5 py-2 text-xs font-semibold rounded-[4px] bg-blue-600 text-white hover:bg-blue-700 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              {giveMutation.isPending ? 'Setting up…' : 'Give portal login'}
            </button>
            {vendor.status === 'pending_approval' && (
              <button type="button" onClick={approveOnly} disabled={isBusy} className={quietButton}>
                Approve only, no login
              </button>
            )}
          </div>
        </div>
      )}

      {ownerInvite && (
        <PortalInviteResult
          name={ownerInvite.member.name}
          email={ownerInvite.member.email}
          inviteUrl={ownerInvite.inviteUrl}
          emailSent={ownerInvite.emailSent}
          onDismiss={() => setOwnerInvite(null)}
        />
      )}

      {ready && !confirmCopy && (
        <div className="flex items-center gap-2 pt-1 border-t border-slate-200 dark:border-slate-700">
          <button type="button" onClick={() => setRiskyAction('turn_off')} disabled={isBusy} className={`${quietButton} mt-2`}>
            Turn off portal login
          </button>
          <button type="button" onClick={() => setRiskyAction('suspend')} disabled={isBusy} className={`${quietButton} mt-2`}>
            Suspend vendor
          </button>
        </div>
      )}

      {riskyAction && confirmCopy && (
        <div className="p-3 rounded-[4px] border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 space-y-2 text-xs">
          <p className="font-semibold text-rose-800 dark:text-rose-300">{confirmCopy.question}</p>
          <p className="text-rose-700 dark:text-rose-300/90">{confirmCopy.detail}</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => runRiskyAction(riskyAction)}
              disabled={isBusy}
              className="px-3 py-1.5 font-semibold rounded-[4px] bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
            >
              {confirmCopy.confirm}
            </button>
            <button type="button" onClick={() => setRiskyAction(null)} className={quietButton}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
