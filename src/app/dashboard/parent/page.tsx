'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { PageHeader } from '@/components/ui/page-header';
import { StatsCard } from '@/components/ui/stats-card';
import { Badge } from '@/components/ui/badge';
import { dataService } from '@/lib/data-service';
import { formatCurrency } from '@/lib/utils';
import { Announcement, AttendanceRecord, DailyLog } from '@/lib/types';
import {
  Heart,
  UserCheck,
  DollarSign,
  Smile,
  ArrowRight,
  Bell,
  MessageSquare,
  Clock,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';

export default function ParentFeedPage() {
  const { user } = useAuth();
  const [myChildren, setMyChildren] = useState<any[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [invoices, setInvoices] = useState<any[]>([]);
  const [dailyLog, setDailyLog] = useState<DailyLog | null>(null);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [todayAttendance, setTodayAttendance] = useState<AttendanceRecord | null>(null);

  useEffect(() => {
    Promise.all([
      dataService.getStudents(),
      dataService.getInvoices(),
      dataService.getAnnouncements(),
    ]).then(([stuList, invList, annList]) => {
      let filtered = stuList;
      if (user && user.role === 'parent') {
        const matches = stuList.filter(
          (s) =>
            (user.phone && s.parent_phone === user.phone) ||
            ((user as any).nic_no && s.parent_nic === (user as any).nic_no)
        );
        if (matches.length > 0) filtered = matches;
      }

      setMyChildren(filtered);
      setInvoices(invList);
      setAnnouncements(annList.filter((a) => !a.target_audience || a.target_audience === 'all' || a.target_audience === 'parents'));

      if (filtered.length > 0) {
        const firstId = filtered[0].id;
        setSelectedStudentId(firstId);
        dataService.getDailyLogForStudent(firstId).then(setDailyLog);
        dataService.getTodayAttendance().then((attList) => {
          const match = attList.find((a) => (a.student?.id || (a as any).student_id) === firstId);
          setTodayAttendance(match || null);
        });
      }
    });
  }, [user]);

  useEffect(() => {
    if (selectedStudentId) {
      dataService.getDailyLogForStudent(selectedStudentId).then(setDailyLog);
      dataService.getTodayAttendance().then((attList) => {
        const match = attList.find((a) => (a.student?.id || (a as any).student_id) === selectedStudentId);
        setTodayAttendance(match || null);
      });
    }
  }, [selectedStudentId]);

  const currentChild = myChildren.find((c) => c.id === selectedStudentId) || myChildren[0];
  const pendingInvoicesTotal = invoices.filter((i) => i.status === 'pending').reduce((sum, i) => sum + i.amount, 0);

  return (
    <div className="space-y-8">
      {/* Header & Child Switcher */}
      <PageHeader
        icon={Heart}
        title="Real-Time Child Activity Feed"
        subtitle={`Welcome, ${user?.full_name || 'Parent Guard'} · Daily activity & school updates`}
        actions={
          myChildren.length > 0 ? (
            <div className="inline-flex p-1.5 bg-slate-100 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shrink-0">
              {myChildren.map((child) => (
                <button
                  key={child.id}
                  onClick={() => setSelectedStudentId(child.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    selectedStudentId === child.id
                      ? 'bg-indigo-600 text-white shadow-md'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  <img
                    src={child.avatar || child.avatar_url || 'https://images.unsplash.com/photo-1543332164-6e82f355badc?w=100'}
                    alt={child.name}
                    className="w-5 h-5 rounded-full object-cover"
                  />
                  <span>{child.name?.split(' ')[0] || 'Child'}</span>
                </button>
              ))}
            </div>
          ) : undefined
        }
      />

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <StatsCard
          title="Classroom"
          value={currentChild?.classroom?.name || 'Preschool Class'}
          subtitle={`Enrolled Student: ${currentChild?.name || 'Child'}`}
          icon={Heart}
          gradientBg="from-indigo-500 to-purple-600"
        />
        <StatsCard
          title="Today's Check-in"
          value={todayAttendance?.check_in_time ? todayAttendance.check_in_time : (todayAttendance?.status === 'absent' ? 'ABSENT' : 'NOT MARKED')}
          subtitle={todayAttendance?.status ? `Status: ${todayAttendance.status.toUpperCase()}` : 'Awaiting check-in'}
          icon={UserCheck}
          gradientBg={todayAttendance?.status === 'present' || todayAttendance?.status === 'late' ? 'from-emerald-500 to-teal-600' : 'from-amber-500 to-orange-600'}
        />
        <StatsCard
          title="Outstanding Fees"
          value={formatCurrency(pendingInvoicesTotal)}
          subtitle={pendingInvoicesTotal > 0 ? 'Payment Due Soon' : 'All Fees Settled'}
          icon={DollarSign}
          gradientBg={pendingInvoicesTotal > 0 ? 'from-amber-500 to-orange-600' : 'from-emerald-500 to-teal-600'}
        />
      </div>

      {/* Main Grid: Feed & Side Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Live Timeline & School Announcements */}
        <div className="lg:col-span-8 space-y-8">
          {/* Announcements & School Notices */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Bell className="w-5 h-5 text-amber-500" /> School Notices & Announcements
              </h3>
              <Badge variant="amber">{announcements.length} Notices</Badge>
            </div>

            {announcements.length > 0 ? (
              <div className="space-y-3">
                {announcements.slice(0, 3).map((ann) => (
                  <div
                    key={ann.id}
                    className="p-4 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/80 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">{ann.title}</h4>
                      <span className="text-[10px] font-mono text-slate-400">
                        {ann.created_at ? new Date(ann.created_at).toLocaleDateString() : ''}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{ann.content}</p>
                    {ann.author && (
                      <p className="text-[10px] font-bold text-amber-700 dark:text-amber-400 pt-1">
                        Posted by {ann.author.full_name} ({ann.author.role})
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 text-center text-slate-400 text-xs italic">
                No active announcements at this time.
              </div>
            )}
          </div>

          {/* Daily Timeline */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-500" /> Live Daily Log — {new Date().toLocaleDateString()}
              </h3>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" title="Live System Sync" />
            </div>

            <div className="relative pl-6 border-l-2 border-indigo-200 dark:border-indigo-900 space-y-6">
              {/* Check-in Card */}
              <div className="relative group">
                <div className="absolute -left-[31px] top-0 p-1.5 rounded-full bg-emerald-500 text-white shadow-md">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-bold text-emerald-600">
                      {todayAttendance?.check_in_time ? `${todayAttendance.check_in_time} — Checked In` : 'Attendance Status'}
                    </span>
                    <span className="text-slate-400">Classroom Register</span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    {todayAttendance?.status === 'present'
                      ? 'Arrived safely at campus'
                      : todayAttendance?.status === 'late'
                      ? 'Arrived (Late Check-in)'
                      : todayAttendance?.status === 'absent'
                      ? 'Marked Absent Today'
                      : 'Pending morning register check'}
                  </h4>
                </div>
              </div>

              {/* Mood & Teacher Notes Card */}
              <div className="relative group">
                <div className="absolute -left-[31px] top-0 p-1.5 rounded-full bg-indigo-500 text-white shadow-md">
                  <Smile className="w-4 h-4" />
                </div>
                <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="font-bold text-indigo-600">Daily Wellness Update</span>
                    <span className="text-slate-400">Lead Teacher Update</span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    Child Mood: <span className="text-indigo-600 capitalize">{dailyLog?.mood || 'Happy'}</span>
                  </h4>
                  {dailyLog?.notes ? (
                    <div className="p-3 bg-indigo-50/60 dark:bg-indigo-950/40 rounded-2xl text-xs text-slate-700 dark:text-slate-300 italic border border-indigo-100 dark:border-indigo-900">
                      <MessageSquare className="w-3.5 h-3.5 text-indigo-500 inline mr-1.5" />
                      "{dailyLog.notes}"
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 italic">Teacher notes will appear here once logged.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Child Card & Quick Action */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm text-center space-y-4">
            <img
              src={currentChild?.avatar || currentChild?.avatar_url || 'https://images.unsplash.com/photo-1543332164-6e82f355badc?w=150'}
              alt={currentChild?.name}
              className="w-24 h-24 rounded-full object-cover mx-auto border-4 border-indigo-500 shadow-md"
            />
            <div>
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">{currentChild?.name || 'Child Name'}</h3>
              <p className="text-xs text-slate-400 font-medium">{currentChild?.classroom?.name || 'Preschool Nursery'}</p>
            </div>

            <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 text-xs text-indigo-700 dark:text-indigo-300 font-semibold space-y-1 border border-indigo-200/80 dark:border-indigo-800">
              <div className="text-slate-500 uppercase tracking-wider text-[10px]">Today's Overall Mood</div>
              <div className="text-lg font-black capitalize flex items-center justify-center gap-1.5">
                <Smile className="w-5 h-5 text-amber-500" /> {dailyLog?.mood || 'happy'}
              </div>
            </div>
          </div>

          <Link
            href="/dashboard/parent/billing"
            className="block p-6 rounded-3xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-700 transition-all space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase font-bold text-indigo-200">Payment Gateway</span>
              <ArrowRight className="w-4 h-4" />
            </div>
            <h4 className="text-base font-extrabold">Pay Outstanding Invoices</h4>
            <p className="text-xs text-indigo-100">Settle term tuition fees securely via credit card or online bank gateway.</p>
          </Link>
        </div>
      </div>
    </div>
  );
}
