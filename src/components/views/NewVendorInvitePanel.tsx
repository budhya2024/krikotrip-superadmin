import React, { useState } from 'react';
import { Link2 } from 'lucide-react';
import { toast } from 'sonner';
import { useReinviteVendorMemberMutation, useVendorMembersQuery } from '../../api/vendors';
import { toUserMessage } from '../../lib/api-error';
import { CopyableLink } from '../common/CopyableLink';

interface NewVendorInvitePanelProps {
  vendorId: string;
  email: string;
  portalAccess: boolean;
  isActive: boolean;
}

const noticeClassName =
  'mt-4 p-3 rounded-[4px] bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/40 text-blue-800 dark:text-blue-300 text-xs space-y-2';

export const NewVendorInvitePanel: React.FC<NewVendorInvitePanelProps> = ({ vendorId, email, portalAccess, isActive }) => {
  const membersQuery = useVendorMembersQuery(portalAccess ? vendorId : null);
  const reinviteMutation = useReinviteVendorMemberMutation();
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);

  if (!portalAccess) {
    return (
      <div className={noticeClassName}>
        Portal access is off. To give this partner a login, turn it on from the vendor&apos;s details, then send the
        invite from Staff &amp; Portal Members.
      </div>
    );
  }

  const owner = membersQuery.data?.find((member) => member.email === email && member.status === 'invited');

  const handleCreateLink = async () => {
    if (!owner) return;
    try {
      const result = await reinviteMutation.mutateAsync({ vendorId, memberId: owner.id });
      setInviteUrl(result.inviteUrl);
    } catch (error: unknown) {
      toast.error(toUserMessage(error));
    }
  };

  return (
    <div className={noticeClassName}>
      {inviteUrl ? (
        <CopyableLink url={inviteUrl} label="Share this link with the partner (valid for 72 hours, single use)" />
      ) : (
        <>
          <p>Create the portal invite link for {email} and share it with the partner.</p>
          <button
            type="button"
            onClick={handleCreateLink}
            disabled={!owner || reinviteMutation.isPending}
            className="px-3 py-1.5 rounded-[4px] bg-blue-600 text-white font-semibold flex items-center gap-1.5 hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5" />
            {reinviteMutation.isPending ? 'Creating link…' : 'Create invite link'}
          </button>
        </>
      )}
      {!isActive && (
        <p className="font-semibold">
          The partner can sign in only after you approve them (status Active).
        </p>
      )}
    </div>
  );
};
