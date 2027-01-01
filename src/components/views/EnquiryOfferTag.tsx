import React from 'react';
import { Tag } from 'lucide-react';
import type { LeadOffer } from '../../api/enquiries';

interface EnquiryOfferTagProps {
  offer: LeadOffer;
  size?: 'sm' | 'md';
}

const sizeClassName = {
  sm: 'text-[11px] px-1.5 py-0.5 max-w-[240px]',
  md: 'text-xs px-2 py-1 max-w-full',
};

const offerLabel = (offer: LeadOffer): string =>
  offer.badgeLabel ? `${offer.title} · ${offer.badgeLabel}` : offer.title;

export const EnquiryOfferTag: React.FC<EnquiryOfferTagProps> = ({ offer, size = 'sm' }) => (
  <span
    title={`Came from offer: ${offerLabel(offer)}`}
    className={`inline-flex items-center gap-1 rounded-[4px] border font-semibold bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-500/10 dark:border-amber-500/30 dark:text-amber-300 ${sizeClassName[size]}`}
  >
    <Tag className="w-3 h-3 shrink-0" />
    <span className="truncate">{offerLabel(offer)}</span>
  </span>
);
