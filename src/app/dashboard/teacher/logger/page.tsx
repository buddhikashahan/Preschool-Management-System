'use client';

import React, { useState, useCallback } from 'react';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { CustomDropdown } from '@/components/ui/dropdown';
import { PageHeader } from '@/components/ui/page-header';
import { useToast } from '@/components/ui/toast-context';
import { CustomDatePicker } from '@/components/ui/date-picker';
import { dataService } from '@/lib/data-service';
import { Student, DailyLog, Classroom } from '@/lib/types';
import { BookOpen, ClipboardList, Smile, MessageSquare } from 'lucide-react';

const MOOD_EMOJI: Record<string, string> = {
  happy: '😊',
  playful: '🎉',
  calm: '😌',
  tired: '😴',
  fussy: '😤',
};

export default function TeacherLoggerPage() {
  const { showToast } = useToast();
  const [classes, setClasses] = React.useState<Classroom[]>([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [classStudents, setClassStudents] = useState<Student[]>([]);
  const [selectedStudentForLog, setSelectedStudentForLog] = useState<Student | null>(null);
  const [logsMap, setLogsMap] = useState<Record<string, DailyLog>>({});
  const [logDate, setLogDate] = useState(new Date().toISOString().split('T')[0]);

  const [logForm, setLogForm] = useState({
    mood: 'happy' as DailyLog['mood'],
    notes: '',
  });

  // Load classes on mount
  React.useEffect(() => {
    dataService.getClasses().then((list) => {
      setClasses(list);
      if (list.length > 0) setSelectedClassId(list[0].id);
    });
  }, []);

  const loadData = useCallback(async () => {
    if (!selectedClassId) return;
    const students = await dataService.getStudents(selectedClassId);
    setClassStudents(students);
    const map: Record<string, DailyLog> = {};
    for (const s of students) {
      const log = await dataService.getDailyLogForStudent(s.id, logDate);
      if (log) map[s.id] = log;
    }
    setLogsMap(map);
  }, [selectedClassId, logDate]);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentForLog) return;

    await dataService.saveDailyLog({
      student_id: selectedStudentForLog.id,
      date: logDate,
      mood: logForm.mood,
      notes: logForm.notes,
    });

    await loadData();
    showToast('Activity Report Saved! 🌟', `Daily update published for ${selectedStudentForLog.name}`, 'success');
    setSelectedStudentForLog(null);
  };

  const classOptions = classes.map((c) => ({ value: c.id, label: c.name }));

  return (
    <div className="space-y-8">
      {/* Header */}
      <PageHeader
        icon={ClipboardList}
        title="Daily Activity Reports"
        subtitle={`${Object.keys(logsMap).length} / ${classStudents.length} reports submitted for ${logDate}`}
        actions={
          <div className="flex flex-col sm:flex-row gap-2 shrink-0 items-center">
            <div className="w-full sm:w-48">
              <CustomDatePicker
                value={logDate}
                onChange={(val) => setLogDate(val)}
              />
            </div>
            {classOptions.length > 0 && (
              <div className="w-full sm:w-56">
                <CustomDropdown
                  options={classOptions}
                  value={selectedClassId}
                  onChange={(val) => setSelectedClassId(val)}
                />
              </div>
            )}
          </div>
        }
      />

      {/* Progress Summary */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Logged Today', value: Object.keys(logsMap).length, color: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-950/30' },
          { label: 'Pending Reports', value: classStudents.length - Object.keys(logsMap).length, color: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-950/30' },
          { label: 'Class Total', value: classStudents.length, color: 'text-indigo-600', bg: 'bg-indigo-50 dark:bg-indigo-950/30' },
        ].map((s) => (
          <div key={s.label} className={`${s.bg} p-4 rounded-2xl border border-slate-100 dark:border-slate-800 text-center`}>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{s.label}</div>
            <div className={`text-2xl font-extrabold ${s.color} mt-1`}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Student Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {classStudents.length === 0 ? (
          <div className="md:col-span-2 flex flex-col items-center justify-center py-16 text-slate-400">
            <BookOpen className="w-12 h-12 mb-3 opacity-30" />
            <p className="font-bold">No students found in this class.</p>
          </div>
        ) : (
          classStudents.map((stu) => {
            const existingLog = logsMap[stu.id];

            return (
              <div
                key={stu.id}
                className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4 hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <img
                        src={stu.avatar || 'https://images.unsplash.com/photo-1595454223600-91fbddbbf247?w=150'}
                        alt={stu.name}
                        className="w-11 h-11 rounded-full object-cover border-2 border-slate-200"
                      />
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                          {stu.name}
                        </h4>
                        <p className="text-[10px] text-slate-400">{stu.notes ? `⚠ ${stu.notes}` : 'No special notes'}</p>
                      </div>
                    </div>
                    <Badge variant={existingLog ? 'success' : 'warning'}>
                      {existingLog ? '✓ LOGGED' : 'PENDING'}
                    </Badge>
                  </div>

                  {existingLog ? (
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl text-xs space-y-1.5 border border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200 font-medium">
                        <Smile className="w-4 h-4 text-indigo-600" />
                        <span>Mood: <strong className="text-indigo-600 capitalize">{MOOD_EMOJI[existingLog.mood ?? ''] ?? '😶'} {existingLog.mood}</strong></span>
                      </div>
                      {existingLog.notes && (
                        <div className="text-slate-600 dark:text-slate-300 flex items-start gap-2 pt-1 border-t border-slate-200/50 dark:border-slate-700">
                          <MessageSquare className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                          <span className="italic">"{existingLog.notes}"</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 italic py-2">No daily update recorded for {logDate} yet.</p>
                  )}
                </div>

                <button
                  onClick={() => {
                    setSelectedStudentForLog(stu);
                    if (existingLog) {
                      setLogForm({
                        mood: existingLog.mood,
                        notes: existingLog.notes || '',
                      });
                    } else {
                      setLogForm({ mood: 'happy', notes: '' });
                    }
                  }}
                  className="w-full py-2.5 rounded-2xl text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800 transition-colors flex items-center justify-center gap-2 cursor-pointer mt-2"
                >
                  <BookOpen className="w-4 h-4" /> {existingLog ? 'Edit Daily Update' : 'Fill Daily Update'}
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Log Entry Modal */}
      <Modal
        isOpen={Boolean(selectedStudentForLog)}
        onClose={() => setSelectedStudentForLog(null)}
        title={`Daily Update — ${selectedStudentForLog?.name}`}
      >
        <form onSubmit={handleSaveLog} className="space-y-5 text-xs font-medium">
          {/* Child Mood Selector */}
          <div>
            <label className="block font-bold text-slate-800 dark:text-slate-200 mb-2">Child's Mood Today</label>
            <div className="grid grid-cols-5 gap-2">
              {(['happy', 'playful', 'calm', 'tired', 'fussy'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setLogForm({ ...logForm, mood: m })}
                  className={`py-2.5 rounded-2xl font-bold capitalize transition-all border text-center flex flex-col items-center gap-1 cursor-pointer ${
                    logForm.mood === m
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/20'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="text-xl">{MOOD_EMOJI[m]}</span>
                  <span className="text-[10px]">{m}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Teacher Notes */}
          <div>
            <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1.5">Teacher Notes for Parents</label>
            <textarea
              rows={4}
              placeholder="Share notes or observations about today's progress..."
              value={logForm.notes}
              onChange={(e) => setLogForm({ ...logForm, notes: e.target.value })}
              className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl outline-none focus:border-indigo-500 text-slate-900 dark:text-white resize-none"
            />
          </div>

          <div className="pt-3 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setSelectedStudentForLog(null)}
              className="px-4 py-2 font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
            >
              Publish to Parent Feed
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
