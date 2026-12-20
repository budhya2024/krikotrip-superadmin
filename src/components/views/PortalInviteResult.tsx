import React from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { CopyableLink } from '../common/CopyableLink';

interface PortalInviteResultProps {
  name: string;
  email: string;
  inviteUrl: string | null;
  emailSent: boolean;
  onDismiss?: () => void;
}

export const PortalInviteResult: React.FC<PortalInviteResultProps> = ({ name, email, inviteUrl, emailSent, onDismiss }) => (
  <div className="p-3 rounded-[4px] border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 space-y-2 text-xs">
    <div className="flex items-start justify-between gap-2">
      <p className="text-slate-700 dark:text-slate-200 flex items-start gap-1.5">
        <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
        {inviteUrl ? (
          <span>
            Invite ready for <strong>{name}</strong>.{' '}
            {emailSent
              ? `We emailed it to ${email}. You can also copy it and send it on WhatsApp.`
              : `Copy this link and send it to ${email} by WhatsApp or email.`}
          </span>
        ) : (
          <span>
            <strong>{name}</strong> already has a login and can sign in now with their email and password.
          </span>
        )}
      </p>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="text-slate-400 hover:text-slate-600 cursor-pointer"
          title="Dismiss"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
    {inviteUrl && (
      <CopyableLink url={inviteUrl} label="They open it, set a password and they are in. Works once, for 72 hours." />
    )}
  </div>
);
