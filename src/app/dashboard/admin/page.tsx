'use client';

import React from 'react';
import Link from 'next/link';
import { StatsCard } from '@/components/ui/stats-card';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { dataService } from '@/lib/data-service';
import { ActivityLog } from '@/lib/data-service';
import { formatCurrency } from '@/lib/utils';
import {
  Users,
  DollarSign,
  School,
  ShieldCheck,
  Receipt,
  Database,
  CheckCircle2,
  ArrowRight,
  Activity,
  ClipboardList,
  Crown,
} from 'lucide-react';

const ROLE_BADGE_COLOR: Record<string, string> = {
  admin: 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
  manager: 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
  teacher: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
  parent: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300',
};

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 2) return 'Just now';
  if (mins < 60) return `${mins} mins ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs > 1 ? 's' : ''} ago`;
  const days = Math.floor(hrs / 24);
  return `${days} day${days > 1 ? 's' : ''} ago`;
}

export default function AdminOverviewPage() {
  const [classes, setClasses] = React.useState<any[]>([]);
  const [students, setStudents] = React.useState<any[]>([]);
  const [invoices, setInvoices] = React.useState<any[]>([]);
  const [expenses, setExpenses] = React.useState<any[]>([]);
  const [activityLogs, setActivityLogs] = React.useState<ActivityLog[]>([]);
  const [attendance, setAttendance] = React.useState<any[]>([]);

  React.useEffect(() => {
    Promise.all([
      dataService.getClasses(),
      dataService.getStudents(),
      dataService.getInvoices(),
      dataService.getExpenses(),
      dataService.getActivityLogs(),
      dataService.getTodayAttendance(),
    ]).then(([clsList, stuList, invList, expList, logList, attList]) => {
      setClasses(clsList);
      setStudents(stuList);
      setInvoices(invList);
      setExpenses(expList);
      setActivityLogs(logList);
      setAttendance(attList);
    });
  }, []);

  const totalRevenue = invoices.filter(i => i.status === 'paid').reduce((sum, i) => sum + i.amount, 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const presentToday = attendance.filter(a => a.status === 'present' || a.status === 'late').length;

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <PageHeader
        icon={Crown}
        title="System Overview & Metrics"
        subtitle="Executive administrator dashboard and system activity overview"
        actions={
          <Link
            href="/dashboard/admin/users"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition-all shrink-0 cursor-pointer"
          >
            <Users className="w-4 h-4" /> User Directory <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        }
      />

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title="Total Collected Revenue"
          value={formatCurrency(totalRevenue)}
          change="+18.4%"
          trend="up"
          icon={DollarSign}
          gradientBg="from-emerald-500 to-teal-600"
        />
        <StatsCard
          title="Total Operating Expenses"
          value={formatCurrency(totalExpenses)}
          subtitle="Staff salaries, meals & supplies"
          icon={Receipt}
          gradientBg="from-rose-500 to-pink-600"
        />
        <StatsCard
          title="Active Enrolled Students"
          value={students.length}
          subtitle={`Across ${classes.length} classes`}
          change="+12%"
          trend="up"
          icon={Users}
          gradientBg="from-indigo-500 to-purple-600"
        />
        <StatsCard
          title="Today's Attendance"
          value={attendance.length > 0 ? `${Math.round((presentToday / students.length) * 100)}%` : '—'}
          subtitle={`${presentToday} of ${students.length} present`}
          icon={ShieldCheck}
          gradientBg="from-amber-500 to-orange-600"
        />
      </div>

      {/* Activity Logs & System Status */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Activity className="w-5 h-5 text-indigo-600" />
              Recent System Activity
            </h3>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          </div>

          <div className="space-y-3">
            {activityLogs.length === 0 ? (
              <div className="text-center py-8 text-slate-400">
                <ClipboardList className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p className="text-xs">No system activity recorded yet.</p>
                <p className="text-[10px] text-slate-300 mt-0.5">Actions like class creation, user updates, and admissions will appear here.</p>
              </div>
            ) : (
              activityLogs.slice(0, 8).map((log) => (
                <div
                  key={log.id}
                  className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between text-xs gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <span className="font-bold text-slate-800 dark:text-slate-200 block truncate">{log.description}</span>
                    <span className="text-slate-400 mt-0.5 block">{timeAgo(log.created_at)}</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${ROLE_BADGE_COLOR[log.actor?.role ?? ''] || 'bg-slate-100 text-slate-600'}`}
                  >
                    {log.actor?.role?.toUpperCase() || 'SYSTEM'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* System Status */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-emerald-100 text-emerald-600 rounded-2xl">
                <Database className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Cloud Database Sync</h3>
                <p className="text-xs text-slate-500">Real-time Connection Status</p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 space-y-2">
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Role Security & Data Encryption Active
              </div>
              <p>Live real-time data sync active across all staff portals.</p>
            </div>
          </div>

          {/* Quick Access Links */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Quick Actions</h3>
            {[
              { label: 'Manage Classes', href: '/dashboard/admin/classes', color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100' },
              { label: 'View All Students', href: '/dashboard/admin/students', color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100' },
              { label: 'Staff Accounts', href: '/dashboard/admin/users', color: 'text-rose-600 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100' },
              { label: 'Expense Audit', href: '/dashboard/admin/expenses', color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100' },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between p-3 rounded-2xl text-xs font-bold transition-colors ${item.color}`}
              >
                <span>{item.label}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
