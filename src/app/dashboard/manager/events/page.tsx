'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { EventModal } from '@/components/event-modal';
import { dataService } from '@/lib/data-service';
import { Event } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';
import { Plus, Sparkles } from 'lucide-react';

export default function ManagerEventsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [isAddEventOpen, setIsAddEventOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);

  const loadEvents = useCallback(async () => {
    const list = await dataService.getEvents();
    setEvents(list);
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <PageHeader
        icon={Sparkles}
        title="Preschool Events & Ceremonies"
        subtitle={`Concerts, Avurudu celebrations, and event surplus accounting · ${events.length} active events`}
        actions={
          <button
            onClick={() => setIsAddEventOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition-all shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Create New Event
          </button>
        }
      />

      {/* Events Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {events.map((evt) => {
          const surplus = Math.max(0, evt.total_collected - evt.total_expenses);
          return (
            <div
              key={evt.id}
              className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 font-mono uppercase tracking-wider">Event</span>
                  <span className="text-xs font-bold text-slate-400 font-mono">Date: {evt.date}</span>
                </div>

                <h3 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">{evt.title}</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">{evt.description}</p>

                <div className="grid grid-cols-2 gap-2 mt-4 p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-100 dark:border-slate-800 text-xs">
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-bold block">Approved Budget</span>
                    <span className="font-extrabold text-slate-800 dark:text-white font-mono">{formatCurrency(evt.budget)}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-bold block">Parent Contribution</span>
                    <span className="font-extrabold text-indigo-600 dark:text-indigo-400 font-mono">LKR {evt.target_contribution}/child</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-bold block">Collected Fund</span>
                    <span className="font-extrabold text-emerald-600 font-mono">{formatCurrency(evt.total_collected)}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-bold block">Expenses</span>
                    <span className="font-extrabold text-rose-600 font-mono">{formatCurrency(evt.total_expenses)}</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  onClick={() => setSelectedEvent(evt)}
                  className="w-full py-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 font-bold text-xs hover:bg-indigo-100 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-amber-500" /> Manage Surplus & Audit ({formatCurrency(surplus)})
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <EventModal
        isOpen={isAddEventOpen || Boolean(selectedEvent)}
        onClose={() => {
          setIsAddEventOpen(false);
          setSelectedEvent(null);
        }}
        event={selectedEvent}
        onSuccess={async () => {
          const list = await dataService.getEvents();
          setEvents(list);
        }}
      />
    </div>
  );
}
