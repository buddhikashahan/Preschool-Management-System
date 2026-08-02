'use client';

import React, { useState, useEffect } from 'react';
import { dataService } from '@/lib/data-service';
import { useAuth } from '@/context/auth-context';
import { Student, DailyLog } from '@/lib/types';
import { PageHeader } from '@/components/ui/page-header';
import { CustomDropdown } from '@/components/ui/dropdown';
import { Badge } from '@/components/ui/badge';
import {
  Shield, Heart, AlertTriangle, Phone,
  ActivitySquare, Sun, Smile, Frown, Meh, Moon, MessageSquare,
} from 'lucide-react';

const MOOD_ICONS: Record<string, { icon: any; color: string; label: string }> = {
  happy:   { icon: Smile,   color: 'text-amber-500', label: 'Happy' },
  playful: { icon: Smile,   color: 'text-indigo-500', label: 'Playful' },
  calm:    { icon: Meh,     color: 'text-emerald-500', label: 'Calm' },
  tired:   { icon: Moon,    color: 'text-purple-400', label: 'Tired' },
  fussy:   { icon: Frown,   color: 'text-rose-400', label: 'Fussy' },
};

function InfoCard({ label, value, icon: Icon, accent = 'indigo' }: { label: string; value: string; icon: any; accent?: string }) {
  const accentMap: Record<string, string> = {
    indigo: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400',
    rose:   'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400',
    emerald:'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400',
    amber:  'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400',
  };
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 flex items-start gap-3">
      <div className={`p-2.5 rounded-xl ${accentMap[accent]}`}>
        <Icon className="w-4 h-4" />
      </div>
      <div>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{label}</p>
        <p className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">{value || 'Not recorded'}</p>
      </div>
    </div>
  );
}

export default function ParentHealthPage() {
  const { user } = useAuth();
  const [children, setChildren] = useState<Student[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [dailyLog, setDailyLog] = useState<DailyLog | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dataService.getStudents().then((list) => {
      let filtered = list;
      if (user && user.role === 'parent') {
        const matches = list.filter(
          (s) => s.parent_phone === user.phone || (s.parent_nic && s.parent_nic === (user as any).nic_no)
        );
        if (matches.length > 0) filtered = matches;
      }
      setChildren(filtered);
      if (filtered.length > 0) {
        setSelectedId(filtered[0].id);
        dataService.getDailyLogForStudent(filtered[0].id).then(setDailyLog);
      }
      setLoading(false);
    });
  }, [user]);

  useEffect(() => {
    if (selectedId) {
      dataService.getDailyLogForStudent(selectedId).then(setDailyLog);
    }
  }, [selectedId]);

  const child = children.find((c) => c.id === selectedId) || children[0];
  const moodInfo = dailyLog?.mood ? MOOD_ICONS[dailyLog.mood] : null;
  const MoodIcon = moodInfo?.icon || Smile;
  const childOptions = children.map((c) => ({ value: c.id, label: c.name }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        icon={Heart}
        title="Child Health & Emergency Protocols"
        subtitle="Official school health record & today's daily wellness log"
        actions={
          children.length > 1 ? (
            <div className="w-56">
              <CustomDropdown
                options={childOptions}
                value={selectedId}
                onChange={(val) => setSelectedId(val)}
              />
            </div>
          ) : undefined
        }
      />

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <div key={i} className="h-20 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />)}
        </div>
      ) : child ? (
        <>
          {/* Medical Profile */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-5">
              <div className="p-2.5 bg-rose-100 dark:bg-rose-950/30 text-rose-600 rounded-2xl">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-extrabold text-slate-900 dark:text-white text-base">Medical & Emergency Card</h2>
                <p className="text-[10px] text-slate-400">School registered health record for {child.name}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <InfoCard label="Known Allergies / Notes" value={child.notes || 'None'} icon={AlertTriangle} accent="rose" />
              <InfoCard label="Emergency Phone" value={child.parent_phone || '—'} icon={Phone} accent="amber" />
              <InfoCard label="Enrolment Date" value={child.created_at?.split('T')[0] || 'N/A'} icon={ActivitySquare} accent="indigo" />
            </div>
          </div>

          {/* Today's Daily Log */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-5">
              <div className="p-2.5 bg-indigo-100 dark:bg-indigo-950/30 text-indigo-600 rounded-2xl">
                <Sun className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-extrabold text-slate-900 dark:text-white text-base">Today's Daily Wellness Log</h2>
                <p className="text-[10px] text-slate-400">Submitted by classroom lead teacher</p>
              </div>
            </div>

            {dailyLog ? (
              <div className="space-y-4">
                {/* Mood */}
                <div className="flex items-center gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                  <MoodIcon className={`w-8 h-8 ${moodInfo?.color || 'text-amber-500'}`} />
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Today's Mood</p>
                    <p className="text-sm font-extrabold text-slate-900 dark:text-white capitalize">{dailyLog.mood || 'Not logged'}</p>
                  </div>
                </div>

                {/* Teacher Notes */}
                {dailyLog.notes && (
                  <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 flex items-start gap-3">
                    <MessageSquare className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[10px] font-bold text-amber-700 dark:text-amber-400 uppercase mb-0.5">Teacher Notes</p>
                      <p className="text-xs text-slate-800 dark:text-slate-200 font-medium">{dailyLog.notes}</p>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-3">
                  <Sun className="w-6 h-6 text-slate-400" />
                </div>
                <p className="text-sm font-bold text-slate-600 dark:text-slate-400">No log for today yet</p>
                <p className="text-xs text-slate-400 mt-1">The teacher will update {child.name}'s daily log during class hours.</p>
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
            <Heart className="w-8 h-8 text-slate-400" />
          </div>
          <p className="text-slate-600 dark:text-slate-400 font-bold">No child records linked to your account</p>
          <p className="text-xs text-slate-400 mt-1">Contact the school admin to link your child to your parent account.</p>
        </div>
      )}
    </div>
  );
}
