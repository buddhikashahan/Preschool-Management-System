import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface StatsCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  change?: string;
  trend?: 'up' | 'down';
  icon: React.ComponentType<{ className?: string }>;
  gradientBg?: string;
}

export function StatsCard({
  title,
  value,
  subtitle,
  change,
  trend,
  icon: Icon,
  gradientBg = 'from-indigo-500 to-purple-600',
}: StatsCardProps) {
  return (
    <div className="relative overflow-hidden bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm hover:shadow-md transition-all">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</p>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-white mt-1 tracking-tight">{value}</h3>
          {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
        </div>

        <div className={`p-4 rounded-2xl bg-gradient-to-br ${gradientBg} text-white shadow-lg shadow-indigo-500/10 shrink-0`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>

      {change && (
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-1.5 text-xs font-medium">
          {trend === 'up' ? (
            <span className="inline-flex items-center text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full">
              <TrendingUp className="w-3.5 h-3.5 mr-1" />
              {change}
            </span>
          ) : (
            <span className="inline-flex items-center text-rose-600 dark:text-rose-400 font-bold bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded-full">
              <TrendingDown className="w-3.5 h-3.5 mr-1" />
              {change}
            </span>
          )}
          <span className="text-slate-400 font-normal">vs last month</span>
        </div>
      )}
    </div>
  );
}
