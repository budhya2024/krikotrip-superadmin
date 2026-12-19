import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Building2, Clock, HandCoins, ReceiptText, Wallet } from 'lucide-react';
import type { NavigationKey } from '../../types';
import { useVendorsQuery } from '../../api/vendors';
import { FOCUS_PARAM } from '../../lib/navigation';
import { DropdownFilter } from '../common/DropdownFilter';
import { PaymentsLedgerPanel } from './PaymentsLedgerPanel';
import { ReceivablesPanel } from './ReceivablesPanel';
import { VendorSettlementPanel } from './VendorSettlementPanel';

interface PaymentsViewProps {
  onNavigate: (tab: NavigationKey, focusId?: string | null) => void;
}

type PaymentsTab = 'receivables' | 'ledger' | 'pending' | 'vendors';

const TABS: { id: PaymentsTab; label: string; icon: typeof Wallet }[] = [
  { id: 'receivables', label: 'Balance due', icon: Wallet },
  { id: 'ledger', label: 'Ledger', icon: ReceiptText },
  { id: 'pending', label: 'Awaiting confirmation', icon: Clock },
  { id: 'vendors', label: 'Cash with vendors', icon: HandCoins },
];

const VENDOR_LIST_LIMIT = 100;

const VendorCashPanel: React.FC = () => {
  const vendorsQuery = useVendorsQuery({ limit: VENDOR_LIST_LIMIT });
  const vendors = vendorsQuery.data?.items ?? [];
  const [selectedVendorId, setSelectedVendorId] = useState<string | null>(null);
  const activeVendor = vendors.find((vendor) => vendor.id === selectedVendorId) ?? vendors[0] ?? null;

  if (vendorsQuery.isLoading) {
    return <p className="text-xs text-slate-400">Loading vendors...</p>;
  }

  if (!activeVendor) {
    return <p className="text-xs text-slate-400">No vendors registered yet.</p>;
  }

  return (
    <div className="space-y-3">
      <DropdownFilter
        label="Vendor"
        value={activeVendor.id}
        icon={<Building2 className="w-3.5 h-3.5 text-blue-600" />}
        options={vendors.map((vendor) => ({ value: vendor.id, label: vendor.businessName, badge: vendor.code }))}
        onChange={setSelectedVendorId}
      />
      <div className="p-4 rounded-[4px] border bg-slate-50/70 dark:bg-slate-900 border-slate-200 dark:border-slate-800">
        <VendorSettlementPanel
          key={activeVendor.id}
          vendorId={activeVendor.id}
          vendorName={activeVendor.businessName}
        />
      </div>
    </div>
  );
};

export const PaymentsView: React.FC<PaymentsViewProps> = ({ onNavigate }) => {
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<PaymentsTab>(() =>
    searchParams.get(FOCUS_PARAM) ? 'pending' : 'receivables',
  );

  const openBooking = (enquiryId: string) => onNavigate('booking-enquiries', enquiryId);

  return (
    <div className="space-y-4">
      <div className="p-1 rounded-[4px] border flex items-center gap-1 overflow-x-auto text-xs bg-white border-slate-200 dark:bg-slate-900 dark:border-slate-800">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-2 rounded-[4px] font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'receivables' && <ReceivablesPanel onOpenBooking={openBooking} />}
      {activeTab === 'ledger' && <PaymentsLedgerPanel onOpenBooking={openBooking} />}
      {activeTab === 'pending' && <PaymentsLedgerPanel fixedStatus="pending" onOpenBooking={openBooking} />}
      {activeTab === 'vendors' && <VendorCashPanel />}
    </div>
  );
};
