import React, { useState } from 'react';
import {
  Plane,
  CalendarCheck2,
  IndianRupee,
  TrendingUp,
  TrendingDown,
  Minus,
  Users,
  Star,
  Building2,
  ArrowUpRight,
  PieChart as PieChartIcon,
  Sparkles,
  MapPin,
  Compass,
  ImageIcon,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import type { NavigationKey } from '../../types';
import { useTheme } from '../../context/use-theme';
import { DropdownFilter } from '../common/DropdownFilter';
import {
  useDashboardDestinationBookingsQuery,
  useDashboardLeadRatioQuery,
  useDashboardRevenueSeriesQuery,
  useDashboardSummaryQuery,
} from '../../api/dashboard';
import { useDestinationsQuery } from '../../api/destinations';
import { useAdminPackagesQuery } from '../../api/packages';
import { useAdminEnquiriesQuery, type EnquiryStatus } from '../../api/enquiries';
import { useVendorsQuery } from '../../api/vendors';
import { formatInr } from '../../lib/format';
import type { BadgeStyle } from '../../lib/payments';

interface DashboardViewProps {
  onNavigate: (tab: NavigationKey, focusId?: string) => void;
}

type StatTrend = 'up' | 'down' | 'flat';

const TREND_STYLES: Record<StatTrend, { icon: typeof TrendingUp; className: string }> = {
  up: { icon: TrendingUp, className: 'text-emerald-600 dark:text-emerald-400' },
  down: { icon: TrendingDown, className: 'text-rose-600 dark:text-rose-400' },
  flat: { icon: Minus, className: 'text-slate-500 dark:text-slate-400' },
};

const REVENUE_CHART_MONTHS = 6;
const RECENT_ENQUIRIES_LIMIT = 4;
const FEATURED_TOURS_LIMIT = 3;
const VENDOR_LOOKUP_LIMIT = 100;

const toTrend = (changePercent: number): StatTrend =>
  changePercent > 0 ? 'up' : changePercent < 0 ? 'down' : 'flat';

const formatChangePercent = (changePercent: number): string =>
  `${changePercent > 0 ? '+' : ''}${changePercent}%`;

const PILL_STYLES = {
  blue: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
  amber: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  emerald: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  rose: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300',
  slate: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400',
};

const ENQUIRY_STATUS_PILLS: Record<EnquiryStatus, BadgeStyle> = {
  new: { label: 'New', className: PILL_STYLES.blue },
  pending: { label: 'Pending', className: PILL_STYLES.amber },
  in_progress: { label: 'In Progress', className: PILL_STYLES.amber },
  confirmed: { label: 'Confirmed', className: PILL_STYLES.emerald },
  completed: { label: 'Completed', className: PILL_STYLES.emerald },
  cancelled: { label: 'Cancelled', className: PILL_STYLES.rose },
};

const vendorLeadPill = (vendorLeadStatus: string): BadgeStyle => {
  switch (vendorLeadStatus) {
    case 'sent_to_vendor':
      return { label: 'Sent to Vendor', className: PILL_STYLES.blue };
    case 'accepted':
      return { label: 'Accepted', className: PILL_STYLES.emerald };
    case 'declined':
      return { label: 'Declined', className: PILL_STYLES.rose };
    default:
      return { label: 'Unassigned', className: PILL_STYLES.slate };
  }
};

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate }) => {
  const { theme } = useTheme();
  const [chartMetric, setChartMetric] = useState<'revenue' | 'bookings'>('revenue');
  const [selectedDestinationFilter, setSelectedDestinationFilter] = useState<string>('All');

  const { data: summaryData } = useDashboardSummaryQuery('month');
  const { data: revenueSeriesData } = useDashboardRevenueSeriesQuery(REVENUE_CHART_MONTHS);
  const { data: destinationBookingsData } = useDashboardDestinationBookingsQuery();
  const { data: destinationsData } = useDestinationsQuery();
  const { data: recentEnquiriesData } = useAdminEnquiriesQuery({ page: 1, limit: RECENT_ENQUIRIES_LIMIT });
  const { data: featuredPackagesData } = useAdminPackagesQuery({
    status: 'published',
    featured: true,
    limit: FEATURED_TOURS_LIMIT,
  });
  const { data: vendorsData } = useVendorsQuery({ limit: VENDOR_LOOKUP_LIMIT });
  const { data: overallLeadRatioData } = useDashboardLeadRatioQuery();
  const { data: leadRatioData } = useDashboardLeadRatioQuery(
    selectedDestinationFilter === 'All' ? undefined : selectedDestinationFilter,
  );

  const totalLeads = leadRatioData?.totalLeads ?? 0;
  const bookingsCount = leadRatioData?.confirmedBookings ?? 0;
  const inProgressCount = (leadRatioData?.inProgressLeads ?? 0) + (leadRatioData?.pendingLeads ?? 0);
  const newLeadsCount = leadRatioData?.newLeads ?? 0;
  const cancelledCount = leadRatioData?.cancelledLeads ?? 0;
  const bookingRatioPercent = (leadRatioData?.bookingRatioPercent ?? 0).toFixed(1);
  const territoryLabel = leadRatioData?.label ?? 'All Destinations Combined';
  const territoryInsight =
    leadRatioData?.insight ?? 'Select a territory to analyze booking conversion trends.';

  const leadShare = (value: number): number => (totalLeads > 0 ? (value / totalLeads) * 100 : 0);

  const leadSegments = [
    {
      name: 'Confirmed Bookings',
      value: bookingsCount,
      color: '#2563eb',
      barClassName: 'bg-blue-600',
      barTitle: `Confirmed Bookings: ${bookingsCount} (${bookingRatioPercent}%)`,
    },
    {
      name: 'In Progress (With Vendor)',
      value: inProgressCount,
      color: '#0284c7',
      barClassName: 'bg-sky-500',
      barTitle: `In Progress / With Vendor: ${inProgressCount}`,
    },
    {
      name: 'New Inquiries',
      value: newLeadsCount,
      color: '#6366f1',
      barClassName: 'bg-indigo-500',
      barTitle: `New Inquiries: ${newLeadsCount}`,
    },
    {
      name: 'Declined / Cancelled',
      value: cancelledCount,
      color: '#f43f5e',
      barClassName: 'bg-rose-500',
      barTitle: `Declined / Cancelled: ${cancelledCount}`,
    },
  ];

  const destinations = destinationsData ?? [];
  const destinationDropdownOptions = [
    {
      value: 'All',
      label: 'All Destinations',
      icon: <Compass className="w-4 h-4 text-blue-600 dark:text-blue-400" />,
      badge: `${overallLeadRatioData?.totalLeads ?? 0} Leads`,
    },
    ...destinations.map((dest) => ({
      value: dest.id,
      label: dest.name,
      icon: <MapPin className="w-4 h-4 text-blue-500" />,
    })),
  ];

  const countryByDestinationId = new Map(destinations.map((dest) => [dest.id, dest.country]));
  const vendorNameById = new Map(
    (vendorsData?.items ?? []).map((vendor) => [vendor.id, vendor.businessName]),
  );

  const recentEnquiries = recentEnquiriesData?.data ?? [];
  const featuredPackages = featuredPackagesData?.data ?? [];
  const publishedDestinationsCount = Object.keys(
    featuredPackagesData?.meta.facets?.destination ?? {},
  ).length;

  const revenueChangePercent = summaryData?.revenueChangePercent ?? 0;
  const travelersChangePercent = summaryData?.travelersChangePercent ?? 0;

  const stats: {
    title: string;
    value: string;
    change: string;
    trend: StatTrend;
    icon: typeof IndianRupee;
  }[] = [
    {
      title: 'Total Revenue',
      value: formatInr(summaryData?.totalRevenuePaise ?? 0),
      change: `${formatChangePercent(revenueChangePercent)} this month`,
      trend: toTrend(revenueChangePercent),
      icon: IndianRupee,
    },
    {
      title: 'Active Tour Packages',
      value: String(summaryData?.activePackages ?? 0),
      change: `${publishedDestinationsCount} destinations`,
      trend: 'up',
      icon: Plane,
    },
    {
      title: 'New Booking Enquiries',
      value: String(summaryData?.newEnquiries ?? 0),
      change: `${summaryData?.pendingQuotes ?? 0} needing quotes`,
      trend: 'up',
      icon: CalendarCheck2,
    },
    {
      title: 'Total Active Travelers',
      value: (summaryData?.activeTravelers ?? 0).toLocaleString('en-IN'),
      change: `${formatChangePercent(travelersChangePercent)} growth`,
      trend: toTrend(travelersChangePercent),
      icon: Users,
    },
  ];

  const cardClassName =
    theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200';
  const gridStroke = theme === 'dark' ? '#334155' : '#e2e8f0';
  const axisStroke = theme === 'dark' ? '#94a3b8' : '#64748b';
  const tooltipStyle = {
    backgroundColor: theme === 'dark' ? '#0f172a' : '#ffffff',
    borderColor: theme === 'dark' ? '#334155' : '#cbd5e1',
    borderRadius: '4px',
    fontSize: '12px',
    color: theme === 'dark' ? '#f8fafc' : '#0f172a',
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          const TrendIcon = TREND_STYLES[stat.trend].icon;
          return (
            <div key={stat.title} className={`p-5 rounded-[4px] border ${cardClassName}`}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-semibold text-slate-600 dark:text-slate-400">
                  {stat.title}
                </span>
                <div className="w-9 h-9 rounded-[4px] bg-blue-50 dark:bg-slate-800 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                {stat.value}
              </div>
              <div
                className={`mt-2 flex items-center gap-1.5 text-xs font-semibold ${TREND_STYLES[stat.trend].className}`}
              >
                <TrendIcon className="w-4 h-4" />
                <span>{stat.change}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className={`lg:col-span-2 rounded-[4px] border p-5 ${cardClassName}`}>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="font-semibold text-base text-slate-900 dark:text-white">
                Revenue & Booking Performance Trend
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Monthly revenue generated from tour reservations
              </p>
            </div>

            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-[4px]">
              <button
                onClick={() => setChartMetric('revenue')}
                className={`px-3 py-1 rounded-[4px] text-xs font-semibold transition-colors ${
                  chartMetric === 'revenue'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                Revenue (₹)
              </button>
              <button
                onClick={() => setChartMetric('bookings')}
                className={`px-3 py-1 rounded-[4px] text-xs font-semibold transition-colors ${
                  chartMetric === 'bookings'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                Bookings Count
              </button>
            </div>
          </div>

          <div className="h-64 w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={revenueSeriesData ?? []}
                margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="colorMetric" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="month" stroke={axisStroke} fontSize={12} tickLine={false} />
                <YAxis
                  stroke={axisStroke}
                  fontSize={12}
                  tickLine={false}
                  tickFormatter={(val) =>
                    chartMetric === 'revenue' ? `₹${(val / 100000).toFixed(1)}L` : `${val}`
                  }
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(value) => [
                    chartMetric === 'revenue'
                      ? `₹${Number(value).toLocaleString('en-IN')}`
                      : `${value} bookings`,
                    chartMetric === 'revenue' ? 'Monthly Revenue' : 'Bookings',
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey={chartMetric}
                  stroke="#2563eb"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#colorMetric)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={`rounded-[4px] border p-5 ${cardClassName}`}>
          <div className="pb-3 border-b border-slate-200 dark:border-slate-800">
            <h3 className="font-semibold text-base text-slate-900 dark:text-white">
              Top Destination Demand
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">Tour reservations by location</p>
          </div>

          <div className="h-64 w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={destinationBookingsData ?? []}
                layout="vertical"
                margin={{ top: 5, right: 15, left: 15, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={gridStroke} />
                <XAxis type="number" stroke={axisStroke} fontSize={11} tickLine={false} />
                <YAxis
                  type="category"
                  dataKey="name"
                  stroke={axisStroke}
                  fontSize={11}
                  tickLine={false}
                  width={90}
                />
                <Tooltip contentStyle={tooltipStyle} formatter={(val) => [`${val} Booked`, 'Volume']} />
                <Bar dataKey="bookings" fill="#3b82f6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className={`rounded-[4px] border p-5 ${cardClassName}`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-[4px] bg-blue-100 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                <PieChartIcon className="w-4 h-4" />
              </div>
              <h3 className="font-semibold text-base text-slate-900 dark:text-white">
                Total Leads vs Confirmed Bookings Ratio
              </h3>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-[4px] bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                Circle Graph
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Analyze inquiry conversion performance across individual destination territories
            </p>
          </div>

          <div className="flex items-center gap-2">
            <DropdownFilter
              label="Territory"
              value={selectedDestinationFilter}
              onChange={setSelectedDestinationFilter}
              options={destinationDropdownOptions}
              icon={<MapPin className="w-4 h-4 text-blue-600 dark:text-blue-400" />}
            />
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 flex flex-col items-center justify-center p-3 rounded-[4px] bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80">
            <div className="relative w-[240px] h-[240px] flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(val, name) => [
                      `${val} leads (${leadShare(Number(val)).toFixed(1)}%)`,
                      name,
                    ]}
                  />
                  <Pie
                    data={leadSegments}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {leadSegments.map((segment) => (
                      <Cell
                        key={segment.name}
                        fill={segment.color}
                        stroke={theme === 'dark' ? '#0f172a' : '#ffffff'}
                        strokeWidth={2}
                      />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>

              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-3xl font-bold text-blue-600 dark:text-blue-400 tracking-tight">
                  {bookingRatioPercent}%
                </span>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Booking Ratio
                </span>
                <span className="text-[10px] text-slate-400 font-medium">
                  {bookingsCount} of {totalLeads} Leads
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 w-full mt-2 pt-3 border-t border-slate-200 dark:border-slate-700">
              {leadSegments.map((segment) => (
                <div key={segment.name} className="flex items-center gap-2 text-xs">
                  <div
                    className="w-3 h-3 rounded-[2px] shrink-0"
                    style={{ backgroundColor: segment.color }}
                  />
                  <div className="flex-1 min-w-0">
                    <span className="text-slate-600 dark:text-slate-400 truncate block">
                      {segment.name}: <strong>{segment.value}</strong>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="p-4 rounded-[4px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80">
              <div className="flex items-center justify-between text-xs font-semibold mb-2">
                <span className="text-slate-700 dark:text-slate-300 font-semibold">
                  Lead Conversion Funnel ({territoryLabel})
                </span>
                <span className="text-emerald-600 dark:text-emerald-400 font-bold text-sm">
                  {bookingRatioPercent}% Converted
                </span>
              </div>

              <div className="h-4 w-full rounded-[4px] overflow-hidden flex bg-slate-200 dark:bg-slate-700">
                {leadSegments.map((segment) => (
                  <div
                    key={segment.name}
                    style={{ width: `${leadShare(segment.value)}%` }}
                    className={`${segment.barClassName} h-full transition-all duration-300`}
                    title={segment.barTitle}
                  />
                ))}
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2 font-medium">
                <span>0 Leads</span>
                <span>{bookingsCount} Bookings Secured</span>
                <span>{totalLeads} Total Inquiries</span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-[4px] border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
                <span className="text-slate-500 block">Total Inquiries</span>
                <span className="text-xl font-semibold text-slate-900 dark:text-white block mt-0.5">
                  {totalLeads} Leads
                </span>
                <span className="text-[11px] text-blue-600 dark:text-blue-400 font-medium">100% Demand</span>
              </div>

              <div className="p-3 rounded-[4px] border border-blue-200 dark:border-blue-900 bg-blue-50/50 dark:bg-blue-950/30">
                <span className="text-blue-700 dark:text-blue-300 block font-semibold">Confirmed Bookings</span>
                <span className="text-xl font-semibold text-blue-600 dark:text-blue-400 block mt-0.5">
                  {bookingsCount} Won
                </span>
                <span className="text-[11px] text-emerald-600 font-semibold">{bookingRatioPercent}% Ratio</span>
              </div>

              <div className="p-3 rounded-[4px] border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
                <span className="text-slate-500 block">Active in Pipeline</span>
                <span className="text-xl font-semibold text-slate-900 dark:text-white block mt-0.5">
                  {inProgressCount + newLeadsCount} Leads
                </span>
                <span className="text-[11px] text-slate-500">With Vendors</span>
              </div>

              <div className="p-3 rounded-[4px] border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
                <span className="text-slate-500 block">Territory Value</span>
                <span className="text-xl font-semibold text-slate-900 dark:text-white block mt-0.5">
                  {formatInr(leadRatioData?.revenuePaise ?? 0)}
                </span>
                <span className="text-[11px] text-slate-500">Gross Sales</span>
              </div>
            </div>

            <div className="p-3.5 rounded-[4px] border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
              <div className="text-xs">
                <span className="font-semibold text-slate-900 dark:text-white">
                  Territory Performance Note:
                </span>{' '}
                <span className="text-slate-600 dark:text-slate-300">{territoryInsight}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className={`lg:col-span-2 rounded-[4px] border p-5 ${cardClassName}`}>
          <div className="flex items-center justify-between pb-3.5 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="font-semibold text-base text-slate-900 dark:text-white">
                Recent Booking Enquiries & Vendor Leads
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Leads dispatched to partner vendors and customer quotations
              </p>
            </div>
            <button
              onClick={() => onNavigate('booking-enquiries')}
              className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
            >
              <span>Manage Leads & Pricing</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto mt-3">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <th className="py-3 px-2">Customer / Tour</th>
                  <th className="py-3 px-2">Assigned Vendor</th>
                  <th className="py-3 px-2">Vendor Lead</th>
                  <th className="py-3 px-2">Quoted Price</th>
                  <th className="py-3 px-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-medium">
                {recentEnquiries.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-400">
                      <CalendarCheck2 className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-700 mb-2" />
                      <p className="font-semibold text-base text-slate-600 dark:text-slate-300">
                        No recent booking enquiries found
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        New enquiries from the website will appear here
                      </p>
                    </td>
                  </tr>
                ) : (
                  recentEnquiries.map((enq) => {
                    const quotedPaise = enq.finalPricePaise ?? enq.estimatePaise;
                    const vendorName = enq.assignedVendorId
                      ? vendorNameById.get(enq.assignedVendorId) ?? 'Assigned Partner'
                      : null;
                    const leadPill = vendorLeadPill(enq.vendorLeadStatus);
                    const statusPill = ENQUIRY_STATUS_PILLS[enq.status];
                    return (
                      <tr
                        key={enq.id}
                        onClick={() => onNavigate('booking-enquiries', enq.id)}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
                      >
                        <td className="py-3.5 px-2">
                          <div className="font-semibold text-slate-900 dark:text-white text-sm">
                            {enq.customerName}
                          </div>
                          <div className="text-xs text-slate-500 truncate max-w-[190px]">
                            {enq.destinationName && (
                              <>
                                <span className="font-semibold text-blue-600 dark:text-blue-400">
                                  [{enq.destinationName}]
                                </span>{' '}
                              </>
                            )}
                            {enq.packageTitle ?? 'Custom Itinerary'}
                          </div>
                        </td>

                        <td className="py-3.5 px-2 text-xs">
                          {vendorName ? (
                            <div className="flex items-center gap-1 text-slate-700 dark:text-slate-300 font-semibold truncate max-w-[150px]">
                              <Building2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                              <span className="truncate">{vendorName}</span>
                            </div>
                          ) : (
                            <span className="text-slate-400 italic">Not Assigned</span>
                          )}
                        </td>

                        <td className="py-3.5 px-2">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-[4px] text-xs font-semibold ${leadPill.className}`}
                          >
                            {leadPill.label}
                          </span>
                        </td>

                        <td className="py-3.5 px-2 font-semibold text-slate-900 dark:text-white text-sm">
                          {quotedPaise === null ? '—' : formatInr(quotedPaise)}
                        </td>

                        <td className="py-3.5 px-2">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-[4px] text-xs font-semibold ${statusPill.className}`}
                          >
                            {statusPill.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className={`rounded-[4px] border p-5 ${cardClassName}`}>
          <div className="flex items-center justify-between pb-3.5 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="font-semibold text-base text-slate-900 dark:text-white">Featured Tours</h3>
              <p className="text-xs text-slate-500 mt-0.5">Top booked holiday packages</p>
            </div>
            <button
              onClick={() => onNavigate('manage-tours')}
              className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              Manage
            </button>
          </div>

          <div className="space-y-3 mt-3">
            {featuredPackages.length === 0 ? (
              <div className="py-12 text-center text-slate-400">
                <Plane className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-700 mb-2" />
                <p className="font-semibold text-base text-slate-600 dark:text-slate-300">
                  No featured packages yet
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Feature a published package to show it here
                </p>
              </div>
            ) : (
              featuredPackages.map((pkg) => {
                const country = countryByDestinationId.get(pkg.destinationId);
                return (
                  <div
                    key={pkg.id}
                    onClick={() => onNavigate('manage-tours')}
                    className="flex items-center gap-3 p-2.5 rounded-[4px] hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition-colors"
                  >
                    {pkg.coverImageUrl ? (
                      <img
                        src={pkg.coverImageUrl}
                        alt={pkg.title}
                        className="w-14 h-14 rounded-[4px] object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-[4px] shrink-0 bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center">
                        <ImageIcon className="w-5 h-5" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {pkg.title}
                      </h4>
                      <p className="text-xs text-slate-500 truncate">
                        {country ? `${pkg.destinationName}, ${country}` : pkg.destinationName}
                      </p>
                      <div className="flex items-center justify-between mt-1.5 text-xs">
                        <span className="font-bold text-blue-600 dark:text-blue-400 text-sm">
                          {formatInr(pkg.pricePaise)}
                        </span>
                        <span className="flex items-center gap-1 text-amber-500 font-semibold">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          {pkg.ratingAvg.toFixed(1)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              onClick={() => onNavigate('manage-tours')}
              className="w-full py-2 px-3 rounded-[4px] text-sm font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-slate-800 hover:bg-blue-100 dark:hover:bg-slate-700/80 transition-colors flex items-center justify-center gap-1.5"
            >
              <span>View All Tour Packages</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
