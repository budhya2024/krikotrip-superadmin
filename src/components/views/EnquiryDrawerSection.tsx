import React from 'react';

interface DrawerSectionProps {
  icon: React.ReactNode;
  title: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

export const DrawerSection: React.FC<DrawerSectionProps> = ({ icon, title, action, className = '', children }) => (
  <div
    className={`p-4 rounded-[4px] border space-y-3 bg-slate-50/70 border-slate-200 dark:bg-slate-800/40 dark:border-slate-700/80 ${className}`}
  >
    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-700">
      <div className="flex items-center gap-2">
        {icon}
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">{title}</h4>
      </div>
      {action}
    </div>
    {children}
  </div>
);
