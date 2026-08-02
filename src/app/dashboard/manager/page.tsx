'use client';

import React from 'react';
import Link from 'next/link';
import { PageHeader } from '@/components/ui/page-header';
import { StatsCard } from '@/components/ui/stats-card';
import { dataService } from '@/lib/data-service';
import { formatCurrency } from '@/lib/utils';
import { ClipboardList, Users, DollarSign, Bell, Receipt, ArrowRight, Building2 } from 'lucide-react';

export default function ManagerOverviewPage() {
  const [admissions, setAdmissions] = React.useState<any[]>([]);
  const [students, setStudents] = React.useState<any[]>([]);
  const [invoices, setInvoices] = React.useState<any[]>([]);
  const [expenses, setExpenses] = React.useState<any[]>([]);

  React.useEffect(() => {
    Promise.all([
      dataService.getAdmissions(),
      dataService.getStudents(),
      dataService.getInvoices(),
      dataService.getExpenses(),
    ]).then(([admList, stuList, invList, expList]) => {
      setAdmissions(admList);
      setStudents(stuList);
      setInvoices(invList);
      setExpenses(expList);
    });
  }, []);

  const pendingAdmissions = admissions.filter((a) => a.status === 'pending');
  const pendingInvoiceCount = invoices.filter((i) => i.status === 'pending').length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <PageHeader
        icon={Building2}
        title="Campus Operations Dashboard"
        subtitle="Rajagiriya Campus operations, student rosters, and admission queue"
        actions={
          <Link
            href="/dashboard/manager/admissions"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition-all shrink-0 cursor-pointer"
          >
            <ClipboardList className="w-4 h-4" /> Admission Queue <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        }
      />

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title="Pending Applications"
          value={pendingAdmissions.length}
          subtitle="Requires Manager Review"
          change="+3 Today"
          trend="up"
          icon={ClipboardList}
          gradientBg="from-amber-500 to-orange-600"
        />
        <StatsCard
          title="Total Enrolled Students"
          value={students.length}
          subtitle="Active Enrolment Rate: 84%"
          icon={Users}
          gradientBg="from-indigo-500 to-purple-600"
        />
        <StatsCard
          title="Pending Invoices"
          value={pendingInvoiceCount}
          subtitle="Outstanding Fees"
          icon={DollarSign}
          gradientBg="from-rose-500 to-pink-600"
        />
        <StatsCard
          title="Campus Expenses"
          value={formatCurrency(expenses.reduce((s, e) => s + e.amount, 0))}
          subtitle="Salaries & Facilities"
          icon={Receipt}
          gradientBg="from-emerald-500 to-teal-600"
        />
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link
          href="/dashboard/manager/admissions"
          className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-md transition-all group"
        >
          <div className="p-3.5 rounded-2xl bg-amber-500 text-white w-fit mb-4">
            <ClipboardList className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-amber-600">Review Applications</h3>
          <p className="text-xs text-slate-500 mt-1">Approve or decline online preschool admissions.</p>
        </Link>

        <Link
          href="/dashboard/manager/billing"
          className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-md transition-all group"
        >
          <div className="p-3.5 rounded-2xl bg-indigo-500 text-white w-fit mb-4">
            <DollarSign className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-indigo-600">Issue Invoices</h3>
          <p className="text-xs text-slate-500 mt-1">Generate term tuition and activity fee statements.</p>
        </Link>

        <Link
          href="/dashboard/manager/announcements"
          className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-md transition-all group"
        >
          <div className="p-3.5 rounded-2xl bg-emerald-500 text-white w-fit mb-4">
            <Bell className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-emerald-600">Publish Announcements</h3>
          <p className="text-xs text-slate-500 mt-1">Broadcast school events and alerts to parent mobile feeds.</p>
        </Link>
      </div>
    </div>
  );
}
