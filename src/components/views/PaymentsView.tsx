import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Building2, Clock, HandCoins, Loader2, ReceiptText, Wallet } from 'lucide-react';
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
  { id: 'receivables', label: 'Balance Due', icon: Wallet },
  { id: 'ledger', label: 'Ledger', icon: ReceiptText },
  { id: 'pending', label: 'Awaiting Confirmation', icon: Clock },
  { id: 'vendors', label: 'Cash with Vendors', icon: HandCoins },
];

const VENDOR_LIST_LIMIT = 100;

const VendorCashPanel: React.FC = () => {
  const vendorsQuery = useVendorsQuery({ limit: VENDOR_LIST_LIMIT });
  const vendors = vendorsQuery.data?.items ?? [];
  const [selectedVendorId, setSelectedVendorId] = useState<string | null>(null);
  const activeVendor = vendors.find((vendor) => vendor.id === selectedVendorId) ?? vendors[0] ?? null;

  if (vendorsQuery.isLoading) {
    return (
      <div className="p-12 flex justify-center rounded-[4px] border shadow-xs bg-white border-slate-200 dark:bg-slate-900 dark:border-slate-800">
        <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
      </div>
    );
  }

  if (!activeVendor) {
    return (
      <div className="py-12 text-center rounded-[4px] border shadow-xs bg-white border-slate-200 dark:bg-slate-900 dark:border-slate-800">
        <Building2 className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-700 mb-2" />
        <p className="font-semibold text-base text-slate-600 dark:text-slate-300">No vendors registered yet</p>
        <p className="text-xs text-slate-400 mt-1">Cash collected by vendors will appear here</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="p-4 rounded-[4px] border bg-white border-slate-200 dark:bg-slate-900 dark:border-slate-800">
        <DropdownFilter
          label="Vendor"
          value={activeVendor.id}
          icon={<Building2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />}
          options={vendors.map((vendor) => ({
            value: vendor.id,
            label: vendor.businessName,
            icon: <Building2 className="w-4 h-4 text-blue-500" />,
            badge: vendor.code,
          }))}
          onChange={setSelectedVendorId}
        />
      </div>

      <div className="rounded-[4px] border overflow-hidden shadow-xs bg-white border-slate-200 dark:bg-slate-900 dark:border-slate-800">
        <div className="px-4 py-3 border-b flex items-center gap-2 text-xs bg-slate-50 border-slate-200 dark:bg-slate-900/90 dark:border-slate-800">
          <span className="font-semibold text-slate-800 dark:text-slate-200">Vendor Cash Settlement</span>
          <span className="text-xs text-slate-400 font-medium">• {activeVendor.businessName}</span>
        </div>
        <div className="p-4">
          <VendorSettlementPanel
            key={activeVendor.id}
            vendorId={activeVendor.id}
            vendorName={activeVendor.businessName}
          />
        </div>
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
    <div className="space-y-5">
      <div className="flex items-center gap-1 p-1 rounded-[4px] border w-fit max-w-full overflow-x-auto bg-slate-100 border-slate-200 dark:bg-slate-900 dark:border-slate-800">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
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
