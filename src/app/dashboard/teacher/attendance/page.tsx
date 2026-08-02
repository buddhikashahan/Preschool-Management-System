'use client';

import React, { useState, useCallback } from 'react';
import { CustomDropdown } from '@/components/ui/dropdown';
import { PageHeader } from '@/components/ui/page-header';
import { useToast } from '@/components/ui/toast-context';
import { dataService } from '@/lib/data-service';
import { Student, AttendanceRecord, Classroom } from '@/lib/types';
import { CheckCircle, XCircle, Clock, Users, UserCheck } from 'lucide-react';

export default function TeacherAttendancePage() {
  const { showToast } = useToast();
  const [classes, setClasses] = React.useState<Classroom[]>([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [classStudents, setClassStudents] = useState<Student[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);

  // Load classes first
  React.useEffect(() => {
    dataService.getClasses().then((list) => {
      setClasses(list);
      if (list.length > 0) setSelectedClassId(list[0].id);
    });
  }, []);

  const loadData = useCallback(async () => {
    if (!selectedClassId) return;
    const [students, att] = await Promise.all([
      dataService.getStudents(selectedClassId),
      dataService.getTodayAttendance(selectedClassId),
    ]);
    setClassStudents(students);
    setAttendanceRecords(att);
  }, [selectedClassId]);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggleAttendance = async (student: Student, status: AttendanceRecord['status']) => {
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const targetDate = new Date().toISOString().split('T')[0];

    // Optimistic UI Update so the button highlights IMMEDIATELY
    setAttendanceRecords((prev) => {
      const existingIdx = prev.findIndex(
        (a) => (a.student?.id || (a as any).student_id) === student.id
      );
      const updatedRec: AttendanceRecord = {
        id: existingIdx >= 0 ? prev[existingIdx].id : `att-${student.id}`,
        student,
        date: targetDate,
        status,
        check_in_time: status !== 'absent' ? nowTime : null,
      };

      if (existingIdx >= 0) {
        const next = [...prev];
        next[existingIdx] = updatedRec;
        return next;
      }
      return [...prev, updatedRec];
    });

    const result = await dataService.toggleAttendance(student.id, status, targetDate, status !== 'absent' ? nowTime : undefined);
    if (result) {
      const messages: Record<string, string> = {
        present: `${student.name} marked as Present ✅`,
        late: `${student.name} marked as Late ⏰`,
        absent: `${student.name} marked as Absent ❌`,
      };
      showToast('Attendance Marked', messages[status] || `${student.name} marked as ${status}`, 'success');
      await loadData();
    }
  };

  const presentCount = attendanceRecords.filter((a) => a.status === 'present' || a.status === 'late').length;
  const absentCount = attendanceRecords.filter((a) => a.status === 'absent').length;
  const classOptions = classes.map((c) => ({ value: c.id, label: c.name }));

  return (
    <div className="space-y-8">
      {/* Header */}
      <PageHeader
        icon={UserCheck}
        title="Daily Attendance Register"
        subtitle={`${presentCount} Present/Late · ${absentCount} Absent · ${Math.max(0, classStudents.length - attendanceRecords.length)} Not Marked`}
        actions={
          classOptions.length > 0 ? (
            <div className="w-full sm:w-64">
              <CustomDropdown
                options={classOptions}
                value={selectedClassId}
                onChange={(val) => setSelectedClassId(val)}
              />
            </div>
          ) : undefined
        }
      />

      {/* Stats Cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-center">
          <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 mb-1">Present / Checked-in</div>
          <div className="text-2xl font-black text-emerald-700 dark:text-emerald-400">{presentCount}</div>
        </div>
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-center">
          <div className="text-[10px] font-bold uppercase tracking-wider text-rose-600 mb-1">Absent</div>
          <div className="text-2xl font-black text-rose-700 dark:text-rose-400">{absentCount}</div>
        </div>
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-800 text-center">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Total Class Roster</div>
          <div className="text-2xl font-black text-slate-700 dark:text-slate-300">{classStudents.length}</div>
        </div>
      </div>

      {/* Attendance Grid */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-600" /> Student Check-in Roster
          </h3>
          <span className="text-xs font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
            Live Synced to Parent Feed
          </span>
        </div>

        {classStudents.length === 0 ? (
          <div className="text-center py-10 text-slate-400 text-xs">No students found in this class.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {classStudents.map((stu) => {
              const rec = attendanceRecords.find(
                (a) => (a.student?.id || (a as any).student_id) === stu.id
              );
              const currentStatus = rec?.status || null;

              return (
                <div
                  key={stu.id}
                  className={`p-4 rounded-2xl border transition-all space-y-3 ${
                    currentStatus === 'present'
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700/80 shadow-xs'
                      : currentStatus === 'late'
                      ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700/80 shadow-xs'
                      : currentStatus === 'absent'
                      ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-300 dark:border-rose-700/80 shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {/* Top Row: Avatar, Student Name & Timestamp */}
                  <div className="flex items-center gap-3">
                    <img
                      src={stu.avatar || 'https://images.unsplash.com/photo-1595454223600-91fbddbbf247?w=150'}
                      alt={stu.name}
                      className="w-11 h-11 rounded-full object-cover border-2 border-white shadow-xs shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <h4 className="text-sm font-extrabold text-slate-900 dark:text-white truncate" title={stu.name}>
                        {stu.name}
                      </h4>
                      <p className="text-[11px] text-slate-500 font-medium flex items-center gap-1 mt-0.5">
                        {rec?.check_in_time ? (
                          <>
                            <Clock className="w-3 h-3 text-emerald-600 shrink-0" /> Checked in: <span className="font-bold font-mono text-emerald-600 dark:text-emerald-400">{rec.check_in_time}</span>
                          </>
                        ) : (
                          'Not checked in today'
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Bottom Row: 3 Equal Segmented Buttons */}
                  <div className="grid grid-cols-3 gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => handleToggleAttendance(stu, 'present')}
                      className={`py-1.5 px-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1 ${
                        currentStatus === 'present'
                          ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30 ring-2 ring-emerald-500 border border-emerald-400'
                          : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-emerald-50 hover:text-emerald-700'
                      }`}
                    >
                      <CheckCircle className="w-3.5 h-3.5 shrink-0" /> Present
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleAttendance(stu, 'late')}
                      className={`py-1.5 px-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1 ${
                        currentStatus === 'late'
                          ? 'bg-amber-600 text-white shadow-md shadow-amber-600/30 ring-2 ring-amber-500 border border-amber-400'
                          : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-amber-50 hover:text-amber-700'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5 shrink-0" /> Late
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleAttendance(stu, 'absent')}
                      className={`py-1.5 px-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1 ${
                        currentStatus === 'absent'
                          ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30 ring-2 ring-rose-500 border border-rose-400'
                          : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-rose-50 hover:text-rose-700'
                      }`}
                    >
                      <XCircle className="w-3.5 h-3.5 shrink-0" /> Absent
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
