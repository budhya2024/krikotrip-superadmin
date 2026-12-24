import React, { useState } from 'react';
import { AlertCircle, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  useReplacePaymentPlanMutation,
  type EnquiryPayments,
  type PaymentDueOn,
  type PaymentParty,
  type PaymentPlanItemInput,
} from '../../api/payments';
import { toUserMessage } from '../../lib/api-error';
import { formatInr, fromPaise } from '../../lib/format';
import { DUE_ON_LABELS, parseRupeesToPaise } from '../../lib/payments';

interface PaymentPlanEditorModalProps {
  payments: EnquiryPayments;
  finalPricePaise: number;
  onClose: () => void;
}

type PlanPreset = 'full' | 'advance' | 'custom';
type AdvanceMode = 'amount' | 'percent';
type BalanceDue = 'date' | 'trip_start';

interface PlanRowDraft {
  key: string;
  label: string;
  amount: string;
  dueOn: PaymentDueOn;
  dueDate: string;
  collector: PaymentParty;
}

interface AdvanceDraft {
  mode: AdvanceMode;
  value: string;
  dueDate: string;
  balanceDue: BalanceDue;
  balanceDueDate: string;
  balanceCollector: PaymentParty;
}

const MAX_PLAN_ITEMS = 12;
const DUE_ON_OPTIONS = Object.keys(DUE_ON_LABELS) as PaymentDueOn[];

const PRESET_LABELS: Record<PlanPreset, string> = {
  full: 'Full Payment',
  advance: 'Advance + Balance',
  custom: 'Custom',
};

const inputClassName =
  'w-full p-2 rounded-[4px] border outline-none font-medium bg-slate-50 border-slate-200 text-slate-900 focus:border-blue-600 dark:bg-slate-800 dark:border-slate-700 dark:text-white dark:focus:border-blue-500';
const labelClassName = 'block font-semibold mb-1 text-slate-700 dark:text-slate-300';
const rowLabelClassName = 'block text-xs font-semibold mb-1 text-slate-700 dark:text-slate-300';

const todayIso = (): string => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
};

const createRow = (row: Omit<PlanRowDraft, 'key'>): PlanRowDraft => ({ ...row, key: crypto.randomUUID() });

const rowsFromPlan = (payments: EnquiryPayments): PlanRowDraft[] =>
  payments.plan.map((item) =>
    createRow({
      label: item.label,
      amount: String(fromPaise(item.amountPaise)),
      dueOn: item.dueOn,
      dueDate: item.dueDate ?? '',
      collector: item.collector,
    }),
  );

const advanceAmountPaise = (advance: AdvanceDraft, finalPricePaise: number): number | null => {
  if (advance.mode === 'amount') return parseRupeesToPaise(advance.value);
  const percent = Number(advance.value);
  if (!Number.isFinite(percent) || percent <= 0 || percent >= 100) return null;
  return Math.round((finalPricePaise * percent) / 100);
};

const buildAdvanceItems = (advance: AdvanceDraft, finalPricePaise: number): PaymentPlanItemInput[] | string => {
  const advancePaise = advanceAmountPaise(advance, finalPricePaise);
  if (advancePaise === null || advancePaise >= finalPricePaise) {
    return 'The advance must be more than zero and less than the final price.';
  }
  if (!advance.dueDate) return 'Choose when the advance is due.';
  if (advance.balanceDue === 'date' && !advance.balanceDueDate) return 'Choose when the balance is due.';
  return [
    { label: 'Advance', amountPaise: advancePaise, dueOn: 'date', dueDate: advance.dueDate, collector: 'agency' },
    {
      label: 'Balance',
      amountPaise: finalPricePaise - advancePaise,
      dueOn: advance.balanceDue,
      dueDate: advance.balanceDue === 'date' ? advance.balanceDueDate : null,
      collector: advance.balanceCollector,
    },
  ];
};

const buildCustomItems = (rows: PlanRowDraft[]): PaymentPlanItemInput[] | string => {
  const items: PaymentPlanItemInput[] = [];
  for (const row of rows) {
    const amountPaise = parseRupeesToPaise(row.amount);
    const label = row.label.trim();
    if (!label) return 'Every part needs a label.';
    if (amountPaise === null) return `"${label}" needs an amount greater than zero.`;
    if (row.dueOn === 'date' && !row.dueDate) return `"${label}" needs a due date.`;
    items.push({
      label,
      amountPaise,
      dueOn: row.dueOn,
      dueDate: row.dueOn === 'date' ? row.dueDate : null,
      collector: row.collector,
    });
  }
  return items;
};

export const PaymentPlanEditorModal: React.FC<PaymentPlanEditorModalProps> = ({
  payments,
  finalPricePaise,
  onClose,
}) => {
  const replacePlanMutation = useReplacePaymentPlanMutation();
  const hasPlan = payments.plan.length > 0;
  const vendorAllowed = payments.vendorCollectionAllowed;

  const [preset, setPreset] = useState<PlanPreset>(hasPlan ? 'custom' : 'advance');
  const [fullDueOn, setFullDueOn] = useState<PaymentDueOn>('trip_start');
  const [fullDueDate, setFullDueDate] = useState(todayIso());
  const [advance, setAdvance] = useState<AdvanceDraft>({
    mode: 'percent',
    value: '30',
    dueDate: todayIso(),
    balanceDue: 'trip_start',
    balanceDueDate: '',
    balanceCollector: 'agency',
  });
  const [rows, setRows] = useState<PlanRowDraft[]>(() =>
    hasPlan
      ? rowsFromPlan(payments)
      : [createRow({ label: 'Advance', amount: '', dueOn: 'date', dueDate: todayIso(), collector: 'agency' })],
  );
  const [error, setError] = useState<string | null>(null);

  const updateAdvance = <K extends keyof AdvanceDraft>(key: K, value: AdvanceDraft[K]) =>
    setAdvance((previous) => ({ ...previous, [key]: value }));

  const updateRow = <K extends keyof PlanRowDraft>(rowKey: string, key: K, value: PlanRowDraft[K]) =>
    setRows((previous) => previous.map((row) => (row.key === rowKey ? { ...row, [key]: value } : row)));

  const buildItems = (): PaymentPlanItemInput[] | string => {
    if (preset === 'full') {
      if (fullDueOn === 'date' && !fullDueDate) return 'Choose when the payment is due.';
      return [
        {
          label: 'Full payment',
          amountPaise: finalPricePaise,
          dueOn: fullDueOn,
          dueDate: fullDueOn === 'date' ? fullDueDate : null,
          collector: 'agency',
        },
      ];
    }
    if (preset === 'advance') return buildAdvanceItems(advance, finalPricePaise);
    return buildCustomItems(rows);
  };

  const built = buildItems();
  const plannedPaise = typeof built === 'string' ? null : built.reduce((sum, item) => sum + item.amountPaise, 0);
  const differencePaise = plannedPaise === null ? null : finalPricePaise - plannedPaise;

  const savePlan = async (items: PaymentPlanItemInput[], successMessage: string) => {
    setError(null);
    try {
      await replacePlanMutation.mutateAsync({ enquiryId: payments.enquiryId, items });
      toast.success(successMessage);
      onClose();
    } catch (saveError: unknown) {
      setError(toUserMessage(saveError));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof built === 'string') {
      setError(built);
      return;
    }
    if (differencePaise !== 0) {
      setError(`The parts must add up to the final price of ${formatInr(finalPricePaise)}.`);
      return;
    }
    savePlan(built, 'Payment plan saved');
  };

  const collectorSelect = (value: PaymentParty, onChange: (collector: PaymentParty) => void) => (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value === 'vendor' ? 'vendor' : 'agency')}
      className={inputClassName}
    >
      <option value="agency">Agency</option>
      <option value="vendor" disabled={!vendorAllowed}>
        Vendor{vendorAllowed ? '' : ' (allow vendor collection first)'}
      </option>
    </select>
  );

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/60">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[4px] border p-6 bg-white border-slate-200 text-slate-900 dark:bg-slate-900 dark:border-slate-800 dark:text-white"
      >
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <span className="text-xs font-semibold text-blue-600 uppercase">Booking #{payments.reference}</span>
            <h3 className="font-semibold text-base text-slate-900 dark:text-white">
              {hasPlan ? 'Edit Payment Plan' : 'Add Payment Plan'}
            </h3>
            <p className="text-xs text-slate-500">
              Parts must add up to the final price of {formatInr(finalPricePaise)}.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-[4px] text-slate-400 hover:text-slate-600 cursor-pointer"
            title="Close"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm">
          <div className="flex items-center gap-2 flex-wrap">
            {(Object.keys(PRESET_LABELS) as PlanPreset[]).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setPreset(option)}
                className={`px-3 py-1.5 rounded-[4px] text-xs font-semibold border transition-colors cursor-pointer ${
                  preset === option
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {PRESET_LABELS[option]}
              </button>
            ))}
          </div>

          {error && (
            <div className="p-3 rounded-[4px] bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/80 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {error}
            </div>
          )}

          {preset === 'full' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelClassName}>Due</label>
                <select
                  value={fullDueOn}
                  onChange={(e) => setFullDueOn(DUE_ON_OPTIONS.find((option) => option === e.target.value) ?? 'date')}
                  className={inputClassName}
                >
                  {DUE_ON_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {DUE_ON_LABELS[option]}
                    </option>
                  ))}
                </select>
              </div>
              {fullDueOn === 'date' && (
                <div>
                  <label className={labelClassName}>Due Date</label>
                  <input
                    type="date"
                    value={fullDueDate}
                    onChange={(e) => setFullDueDate(e.target.value)}
                    className={inputClassName}
                  />
                </div>
              )}
              <p className="sm:col-span-2 text-[11px] text-slate-400">
                One part of {formatInr(finalPricePaise)}, collected by the agency.
              </p>
            </div>
          )}

          {preset === 'advance' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={labelClassName}>Advance As</label>
                <select
                  value={advance.mode}
                  onChange={(e) => updateAdvance('mode', e.target.value === 'amount' ? 'amount' : 'percent')}
                  className={inputClassName}
                >
                  <option value="percent">Percent of price</option>
                  <option value="amount">Amount (₹)</option>
                </select>
              </div>
              <div>
                <label className={labelClassName}>{advance.mode === 'percent' ? 'Advance (%)' : 'Advance (₹)'}</label>
                <input
                  type="number"
                  min="0"
                  step={advance.mode === 'percent' ? '1' : '0.01'}
                  value={advance.value}
                  onChange={(e) => updateAdvance('value', e.target.value)}
                  className={inputClassName}
                />
              </div>
              <div>
                <label className={labelClassName}>Advance Due By</label>
                <input
                  type="date"
                  value={advance.dueDate}
                  onChange={(e) => updateAdvance('dueDate', e.target.value)}
                  className={inputClassName}
                />
              </div>
              <div>
                <label className={labelClassName}>Balance Due</label>
                <select
                  value={advance.balanceDue}
                  onChange={(e) => updateAdvance('balanceDue', e.target.value === 'date' ? 'date' : 'trip_start')}
                  className={inputClassName}
                >
                  <option value="trip_start">On arrival (trip start)</option>
                  <option value="date">By a date</option>
                </select>
              </div>
              {advance.balanceDue === 'date' && (
                <div>
                  <label className={labelClassName}>Balance Due By</label>
                  <input
                    type="date"
                    value={advance.balanceDueDate}
                    onChange={(e) => updateAdvance('balanceDueDate', e.target.value)}
                    className={inputClassName}
                  />
                </div>
              )}
              <div>
                <label className={labelClassName}>Balance Collected By</label>
                {collectorSelect(advance.balanceCollector, (collector) => updateAdvance('balanceCollector', collector))}
              </div>
            </div>
          )}

          {preset === 'custom' && (
            <div className="space-y-2">
              {rows.map((row) => (
                <div
                  key={row.key}
                  className="grid grid-cols-2 sm:grid-cols-[1.2fr_1fr_1fr_1fr_1fr_auto] gap-2 items-end p-3 rounded-[4px] bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 text-xs"
                >
                  <div>
                    <label className={rowLabelClassName}>Label</label>
                    <input
                      type="text"
                      maxLength={60}
                      value={row.label}
                      onChange={(e) => updateRow(row.key, 'label', e.target.value)}
                      className={inputClassName}
                    />
                  </div>
                  <div>
                    <label className={rowLabelClassName}>Amount (₹)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={row.amount}
                      onChange={(e) => updateRow(row.key, 'amount', e.target.value)}
                      className={inputClassName}
                    />
                  </div>
                  <div>
                    <label className={rowLabelClassName}>Due</label>
                    <select
                      value={row.dueOn}
                      onChange={(e) =>
                        updateRow(row.key, 'dueOn', DUE_ON_OPTIONS.find((option) => option === e.target.value) ?? 'date')
                      }
                      className={inputClassName}
                    >
                      {DUE_ON_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {DUE_ON_LABELS[option]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={rowLabelClassName}>Due Date</label>
                    <input
                      type="date"
                      disabled={row.dueOn !== 'date'}
                      value={row.dueOn === 'date' ? row.dueDate : ''}
                      onChange={(e) => updateRow(row.key, 'dueDate', e.target.value)}
                      className={`${inputClassName} disabled:opacity-50`}
                    />
                  </div>
                  <div>
                    <label className={rowLabelClassName}>Collector</label>
                    {collectorSelect(row.collector, (collector) => updateRow(row.key, 'collector', collector))}
                  </div>
                  <button
                    type="button"
                    disabled={rows.length === 1}
                    onClick={() => setRows((previous) => previous.filter((item) => item.key !== row.key))}
                    className="p-2 rounded-[4px] text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-30 cursor-pointer"
                    title="Remove part"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                disabled={rows.length >= MAX_PLAN_ITEMS}
                onClick={() =>
                  setRows((previous) => [
                    ...previous,
                    createRow({ label: '', amount: '', dueOn: 'trip_start', dueDate: '', collector: 'agency' }),
                  ])
                }
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 disabled:opacity-50 disabled:no-underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Part</span>
              </button>
            </div>
          )}

          <div className="p-3.5 rounded-[4px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
            <span className="text-slate-500">
              Planned {plannedPaise === null ? '—' : formatInr(plannedPaise)} of {formatInr(finalPricePaise)}
            </span>
            {differencePaise !== null && differencePaise !== 0 && (
              <span className="font-semibold text-rose-600 dark:text-rose-400">
                {differencePaise > 0
                  ? `${formatInr(differencePaise)} still unplanned`
                  : `${formatInr(-differencePaise)} over the price`}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            {hasPlan ? (
              <button
                type="button"
                disabled={replacePlanMutation.isPending}
                onClick={() => savePlan([], 'Payment plan removed')}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-[4px] border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove Plan</span>
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-semibold rounded-[4px] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={replacePlanMutation.isPending}
                className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-[4px] disabled:opacity-50 cursor-pointer"
              >
                {replacePlanMutation.isPending ? 'Saving...' : 'Save Plan'}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
