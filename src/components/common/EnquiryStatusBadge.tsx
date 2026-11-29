import React from 'react';
import type { EnquiryStatus } from '../../api/enquiries';
import { getEnquiryStatusBadge } from '../../lib/enquiry-status';

interface EnquiryStatusBadgeProps {
  status: EnquiryStatus;
}

export const EnquiryStatusBadge: React.FC<EnquiryStatusBadgeProps> = ({ status }) => {
  const badge = getEnquiryStatusBadge(status);
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] text-xs font-semibold border ${badge.className}`}
    >
      {badge.icon}
      <span>{badge.label}</span>
    </span>
  );
};
