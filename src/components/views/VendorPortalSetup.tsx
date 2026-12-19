import React from 'react';
import { CheckCircle2, Circle, KeyRound, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import {
  useUpdateVendorPortalAccessMutation,
  useUpdateVendorStatusMutation,
  useVendorMembersQuery,
  type AdminVendorDetail,
} from '../../api/vendors';

interface VendorPortalSetupProps {
  vendor: AdminVendorDetail;
}

interface SetupStepProps {
  number: number;
  done: boolean;
  title: string;
  detail: string;
  action?: React.ReactNode;
}

const primaryButton =
  'px-3 py-1.5 text-xs font-semibold rounded-[4px] bg-blue-600 text-white hover:bg-blue-700 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer';
const quietButton =
  'px-3 py-1.5 text-xs font-semibold rounded-[4px] border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer';

const SetupStep: React.FC<SetupStepProps> = ({ number, done, title, detail, action }) => (
  <div className="flex items-start justify-between gap-3">
    <div className="flex items-start gap-2.5">
      {done ? (
        <CheckCircle2 className="w-4 h-4 mt-0.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
      ) : (
        <Circle className="w-4 h-4 mt-0.5 text-slate-400 shrink-0" />
      )}
      <div>
        <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
          {number}. {title}
        </p>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{detail}</p>
      </div>
    </div>
    {action}
  </div>
);

const approvalDetail = (status: AdminVendorDetail['status']): string => {
  if (status === 'active') return 'Approved. The vendor can receive leads.';
  if (status === 'suspended') return 'Suspended. Nobody from this vendor can sign in.';
  return 'Pending approval. The vendor cannot sign in until approved.';
};

export const VendorPortalSetup: React.FC<VendorPortalSetupProps> = ({ vendor }) => {
  const statusMutation = useUpdateVendorStatusMutation();
  const accessMutation = useUpdateVendorPortalAccessMutation();
  const membersQuery = useVendorMembersQuery(vendor.id);
  const isActive = vendor.status === 'active';
  const joinedCount = (membersQuery.data ?? []).filter((member) => member.status === 'active').length;

  const approve = () =>
    statusMutation.mutate(
      { id: vendor.id, status: 'active' },
      { onSuccess: () => toast.success(`${vendor.businessName} approved`) },
    );

  const setPortalAccess = (portalAccess: boolean) =>
    accessMutation.mutate(
      { id: vendor.id, portalAccess },
      { onSuccess: () => toast.success(portalAccess ? 'Portal login turned on' : 'Portal login turned off') },
    );

  const portalDetail = vendor.portalAccess
    ? 'On. Members can sign in to the vendor portal.'
    : isActive
      ? 'Off. Nobody from this vendor can sign in.'
      : 'Off. Approve the vendor first, then turn this on.';

  return (
    <div className="p-4 rounded-[4px] border space-y-3 bg-slate-50 border-slate-200 dark:bg-slate-800/40 dark:border-slate-700">
      <div>
        <h4 className="font-semibold text-xs uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
          <KeyRound className="w-3.5 h-3.5" />
          Portal login setup
        </h4>
        <p className="text-xs text-slate-500 mt-0.5">A vendor can sign in only when all three steps are done.</p>
      </div>

      <SetupStep
        number={1}
        done={isActive}
        title="Approve vendor"
        detail={approvalDetail(vendor.status)}
        action={
          !isActive && (
            <button type="button" onClick={approve} disabled={statusMutation.isPending} className={primaryButton}>
              <ShieldCheck className="w-3.5 h-3.5" />
              {vendor.status === 'suspended' ? 'Reactivate' : 'Approve'}
            </button>
          )
        }
      />

      <SetupStep
        number={2}
        done={vendor.portalAccess}
        title="Portal login"
        detail={portalDetail}
        action={
          vendor.portalAccess ? (
            <button
              type="button"
              onClick={() => setPortalAccess(false)}
              disabled={accessMutation.isPending}
              className={quietButton}
            >
              Turn off
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setPortalAccess(true)}
              disabled={!isActive || accessMutation.isPending}
              title={isActive ? undefined : 'Approve the vendor first'}
              className={primaryButton}
            >
              Turn on
            </button>
          )
        }
      />

      <SetupStep
        number={3}
        done={joinedCount > 0}
        title="Invite people"
        detail={
          joinedCount > 0
            ? `${joinedCount} ${joinedCount === 1 ? 'person has' : 'people have'} accepted. Invite more below.`
            : 'Use Resend invite or Invite member below, then share the copied link (it is also emailed).'
        }
      />
    </div>
  );
};
