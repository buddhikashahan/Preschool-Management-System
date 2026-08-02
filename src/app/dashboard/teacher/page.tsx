'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { PageHeader } from '@/components/ui/page-header';
import { StatsCard } from '@/components/ui/stats-card';
import { DataTable, ColumnDef } from '@/components/ui/data-table';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { DynamicForm, FormFieldDef } from '@/components/ui/dynamic-form';
import { useToast } from '@/components/ui/toast-context';
import { dataService } from '@/lib/data-service';
import { Student, AttendanceRecord, DailyLog, Classroom, UserProfile } from '@/lib/types';
import {
  UserCheck,
  Smile,
  ClipboardList,
  MessageSquare,
  ArrowRight,
  Plus,
  BookOpen,
  Calendar,
  Phone,
  CheckCircle,
  Clock,
  XCircle,
  Activity,
  Heart,
} from 'lucide-react';

export default function TeacherOverviewPage() {
  const { showToast } = useToast();

  // Master Data State
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [assignedClasses, setAssignedClasses] = useState<Classroom[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>('');

  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [dailyLogs, setDailyLogs] = useState<DailyLog[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Quick Activity Log Modal
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [activityForm, setActivityForm] = useState({
    meal_status: 'full',
    nap_time: '1 hour',
    mood: 'happy' as const,
    activities: 'Drawing & Storytelling',
    notes: '',
  });

  // Load Teacher Overview Data
  const loadTeacherData = useCallback(async () => {
    try {
      const [allClasses, allStudents, profile] = await Promise.all([
        dataService.getClasses(),
        dataService.getStudents(),
        dataService.getCurrentUser(),
      ]);

      setCurrentUser(profile);
      setAssignedClasses(allClasses);

      const activeClass = allClasses[0]?.id || '';
      setSelectedClassId(activeClass);

      const [att, logs, msgs] = await Promise.all([
        dataService.getTodayAttendance(activeClass),
        dataService.getDailyLogs(activeClass),
        profile?.id ? dataService.getMessages(profile.id) : Promise.resolve([]),
      ]);

      const classStudents = activeClass
        ? allStudents.filter((s) => s.classroom?.id === activeClass || (s as any).classroom_id === activeClass)
        : allStudents;

      setStudents(classStudents.length > 0 ? classStudents : allStudents);
      setAttendance(att);
      setDailyLogs(logs);

      if (profile?.id) {
        const unread = msgs.filter((m) => m.receiver?.id === profile.id && !m.is_read).length;
        setUnreadCount(unread);
      }
    } catch (err) {
      console.error('[TeacherOverview] Error loading data:', err);
    }
  }, []);

  useEffect(() => {
    loadTeacherData();
  }, [loadTeacherData]);

  // Calculations
  const presentCount = attendance.filter((a) => a.status === 'present' || a.status === 'late').length;
  const attendanceRate = students.length > 0 ? Math.round((presentCount / students.length) * 100) : 0;

  // Open Log Modal for specific student
  const openLogModal = (student: Student) => {
    setSelectedStudent(student);
    setActivityForm({
      meal_status: 'full',
      nap_time: '1 hour',
      mood: 'happy',
      activities: 'Drawing & Storytelling',
      notes: '',
    });
    setIsLogModalOpen(true);
  };

  // Submit Activity Log
  const handleLogSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    setIsSubmitting(true);
    try {
      await dataService.addDailyLog({
        student_id: selectedStudent.id,
        meal_status: activityForm.meal_status,
        nap_time: activityForm.nap_time,
        mood: activityForm.mood,
        activities: activityForm.activities.split(',').map((a) => a.trim()),
        notes: activityForm.notes,
      });

      showToast('Activity Logged 📖', `Logged daily report for ${selectedStudent.name}.`, 'success');
      await loadTeacherData();
      setIsLogModalOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Student Table Columns
  const studentColumns: ColumnDef<Student>[] = [
    {
      key: 'name',
      header: 'Student Name & Class',
      render: (s) => (
        <div className="flex items-center gap-3">
          <img
            src={s.avatar || 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=150'}
            alt={s.name}
            className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
          />
          <div>
            <div className="font-bold text-slate-900 dark:text-white">{s.name}</div>
            <div className="text-[11px] text-slate-400">{s.classroom?.name || 'Classroom A-1'}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'gender',
      header: 'Gender & Age',
      render: (s) => (
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          {s.gender || 'N/A'} · DOB: {s.birthday || 'N/A'}
        </span>
      ),
    },
    {
      key: 'status',
      header: "Today's Attendance Status",
      render: (s) => {
        const rec = attendance.find((a) => (a.student?.id || (a as any).student_id) === s.id);
        if (!rec)
          return (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold text-slate-400 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              NOT MARKED YET
            </span>
          );

        if (rec.status === 'present')
          return (
            <span className="px-3 py-1 rounded-full text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300 bg-emerald-100/90 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-700 shadow-2xs inline-flex items-center gap-1.5">
              <CheckCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              PRESENT ({rec.check_in_time || '08:00 AM'})
            </span>
          );

        if (rec.status === 'late')
          return (
            <span className="px-3 py-1 rounded-full text-[11px] font-extrabold text-amber-700 dark:text-amber-300 bg-amber-100/90 dark:bg-amber-950/80 border border-amber-300 dark:border-amber-700 shadow-2xs inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              LATE ({rec.check_in_time || '09:15 AM'})
            </span>
          );

        return (
          <span className="px-3 py-1 rounded-full text-[11px] font-extrabold text-rose-700 dark:text-rose-300 bg-rose-100/90 dark:bg-rose-950/80 border border-rose-300 dark:border-rose-700 shadow-2xs inline-flex items-center gap-1.5">
            <XCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
            ABSENT
          </span>
        );
      },
    },
    {
      key: 'parent_phone',
      header: 'Parent Contact',
      render: (s) => (
        <a
          href={`tel:${s.parent_phone}`}
          className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1 hover:underline"
        >
          <Phone className="w-3 h-3" /> {s.parent_phone || 'N/A'}
        </a>
      ),
    },
  ];

  // Dynamic Activity Form Fields
  const activityFormFields: FormFieldDef[] = [
    {
      name: 'meal_status',
      label: 'Meal Consumption Status',
      type: 'select',
      required: true,
      options: [
        { value: 'full', label: '🥣 Ate All Meals (100%)' },
        { value: 'partial', label: '🍲 Ate Half Meal (50%)' },
        { value: 'refused', label: '❌ Refused Meal' },
      ],
    },
    {
      name: 'nap_time',
      label: 'Nap Time Duration',
      type: 'select',
      required: true,
      options: [
        { value: '1 hour', label: '😴 1 Hour Nap' },
        { value: '2 hours', label: '😴 2 Hours Deep Sleep' },
        { value: 'No nap', label: '👀 No Nap (Resting)' },
      ],
    },
    {
      name: 'mood',
      label: 'Student Mood Today',
      type: 'select',
      required: true,
      options: [
        { value: 'happy', label: '😊 Happy & Energetic' },
        { value: 'playful', label: '🎨 Playful & Creative' },
        { value: 'calm', label: '🧘 Calm & Attentive' },
        { value: 'tired', label: '🥱 Tired' },
        { value: 'fussy', label: '😢 Fussy / Crying' },
      ],
    },
    {
      name: 'activities',
      label: 'Learning Activities (Comma separated)',
      type: 'text',
      required: true,
      placeholder: 'e.g. Painting, Rhymes, Building Blocks',
      colSpan: 'full',
    },
    {
      name: 'notes',
      label: 'Teacher Notes for Parent',
      type: 'textarea',
      placeholder: 'Special observations, health notes, or positive behavior highlights...',
      rows: 2,
      colSpan: 'full',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header Container */}
      <PageHeader
        icon={UserCheck}
        title="Teacher Classroom Console"
        subtitle={`Welcome back, ${currentUser?.full_name || 'Teacher'} · Managing assigned preschool classrooms`}
        actions={
          <div className="flex items-center gap-2.5">
            <Link
              href="/dashboard/teacher/attendance"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
            >
              <UserCheck className="w-4 h-4" /> Attendance Register
            </Link>

            <Link
              href="/dashboard/teacher/logger"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
            >
              <ClipboardList className="w-4 h-4" /> Activity Logger
            </Link>
          </div>
        }
      />

      {/* KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Today's Attendance"
          value={`${attendanceRate}%`}
          subtitle={`${presentCount} / ${students.length} Checked In`}
          icon={UserCheck}
          gradientBg="from-emerald-500 to-teal-600"
        />
        <StatsCard
          title="Class Roster"
          value={`${students.length} Students`}
          subtitle={assignedClasses[0]?.name || 'Assigned Class'}
          icon={Smile}
          gradientBg="from-indigo-500 to-purple-600"
        />
        <StatsCard
          title="Daily Reports Logged"
          value={`${dailyLogs.length} Reports`}
          subtitle="Real-time parent feed synced"
          icon={ClipboardList}
          gradientBg="from-amber-500 to-orange-600"
        />
        <StatsCard
          title="Parent Direct Messages"
          value={`${unreadCount} Unread`}
          subtitle="Staff & Parent Chat Hub"
          icon={MessageSquare}
          gradientBg="from-purple-500 to-pink-600"
        />
      </div>

      {/* Quick Action Navigation Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link
          href="/dashboard/teacher/attendance"
          className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-all group"
        >
          <div className="p-3.5 rounded-2xl bg-emerald-500 text-white w-fit mb-4 group-hover:scale-105 transition-transform">
            <UserCheck className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-extrabold text-slate-900 dark:text-white group-hover:text-emerald-600 flex items-center justify-between">
            Attendance Register <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
          </h3>
          <p className="text-xs text-slate-500 mt-1">Mark student arrival, absence, or late check-in times for today.</p>
        </Link>

        <Link
          href="/dashboard/teacher/logger"
          className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-all group"
        >
          <div className="p-3.5 rounded-2xl bg-indigo-500 text-white w-fit mb-4 group-hover:scale-105 transition-transform">
            <ClipboardList className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-extrabold text-slate-900 dark:text-white group-hover:text-indigo-600 flex items-center justify-between">
            Daily Activity Logger <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
          </h3>
          <p className="text-xs text-slate-500 mt-1">Log meals, nap times, mood, and photos for real-time parent updates.</p>
        </Link>

        <Link
          href="/dashboard/teacher/messages"
          className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-all group"
        >
          <div className="p-3.5 rounded-2xl bg-purple-500 text-white w-fit mb-4 group-hover:scale-105 transition-transform">
            <MessageSquare className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-extrabold text-slate-900 dark:text-white group-hover:text-purple-600 flex items-center justify-between">
            Parent Direct Chat <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
          </h3>
          <p className="text-xs text-slate-500 mt-1">Direct instant messaging with parents of assigned classroom students.</p>
        </Link>
      </div>

      {/* Classroom Student Roster Table */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-600" /> Classroom Student Roster
          </h3>

          {assignedClasses.length > 1 && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-400">Class:</span>
              <select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-white border-0 outline-none"
              >
                {assignedClasses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <DataTable
          columns={studentColumns}
          data={students}
          keyExtractor={(s) => s.id}
          searchPlaceholder="Search student name, parent phone..."
          emptyMessage="No students assigned to this classroom."
          actions={(s) => (
            <button
              onClick={() => openLogModal(s)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900 text-indigo-600 dark:text-indigo-300 font-bold text-xs transition-all cursor-pointer"
              title="Log Daily Activity"
            >
              <Plus className="w-3.5 h-3.5" /> Log Activity
            </button>
          )}
        />
      </div>

      {/* Quick Activity Log Modal */}
      <Modal
        isOpen={isLogModalOpen}
        onClose={() => setIsLogModalOpen(false)}
        title={`Log Daily Activity — ${selectedStudent?.name}`}
      >
        <DynamicForm
          fields={activityFormFields}
          values={activityForm}
          onChange={(name, val) => setActivityForm((prev) => ({ ...prev, [name]: val }))}
          onSubmit={handleLogSubmit}
          onCancel={() => setIsLogModalOpen(false)}
          submitText="Submit Activity Log"
          isSubmitting={isSubmitting}
        />
      </Modal>
    </div>
  );
}
