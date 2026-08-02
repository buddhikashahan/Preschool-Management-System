'use client';

import React from 'react';

export interface PageHeaderProps {
  icon?: React.ComponentType<{ className?: string }>;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

/**
 * Standardized PageHeader component with clean typography and right-aligned actions.
 */
export function PageHeader({
  icon: Icon,
  title,
  subtitle,
  actions,
  className = '',
}: PageHeaderProps) {
  return (
    <div
      className={`bg-white dark:bg-slate-900 p-6 sm:p-7 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4 ${className}`}
    >
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex-1 min-w-0 space-y-1">
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-3 tracking-tight">
            {Icon && <Icon className="w-6 h-6 text-indigo-600 dark:text-indigo-400 shrink-0" />}
            <span className="leading-tight">{title}</span>
          </h1>
          {subtitle && (
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>

        {actions && (
          <div className="flex flex-wrap items-center justify-end gap-2.5 shrink-0 pt-3 xl:pt-0 border-t xl:border-t-0 border-slate-100 dark:border-slate-800/80 w-full xl:w-auto">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}
