'use client';

import React, { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/modal';
import { DynamicForm, FormFieldDef } from '@/components/ui/dynamic-form';
import { useToast } from '@/components/ui/toast-context';
import { dataService } from '@/lib/data-service';
import { Event } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';
import { ArrowUpRight, Sparkles, CheckCircle2 } from 'lucide-react';

interface EventModalProps {
  isOpen: boolean;
  onClose: () => void;
  event?: Event | null;
  onSuccess?: () => void;
}

export function EventModal({ isOpen, onClose, event, onSuccess }: EventModalProps) {
  const { showToast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [form, setForm] = useState({
    title: '',
    date: new Date().toISOString().split('T')[0],
    description: '',
    budget: '',
    targetContribution: '',
  });

  useEffect(() => {
    if (event) {
      setForm({
        title: event.title,
        date: event.date || new Date().toISOString().split('T')[0],
        description: event.description || '',
        budget: String(event.budget),
        targetContribution: String(event.target_contribution),
      });
    } else {
      setForm({
        title: '',
        date: new Date().toISOString().split('T')[0],
        description: '',
        budget: '100000',
        targetContribution: '2500',
      });
    }
  }, [event, isOpen]);

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const created = await dataService.addEvent({
        title: form.title,
        date: form.date || new Date().toISOString().split('T')[0],
        description: form.description,
        budget: Number(form.budget),
        target_contribution: Number(form.targetContribution),
      });

      showToast('Preschool Event Created! 🎭', `Created event "${created?.title || form.title}"`, 'success');
      if (onSuccess) onSuccess();
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTransferSurplus = async (evtId: string) => {
    const surplus = (event?.total_collected || 0) - (event?.total_expenses || 0);
    const ok = await dataService.transferEventSurplus(evtId, surplus);
    if (ok) {
      showToast(
        'Surplus Balance Transferred! 💰',
        `LKR ${formatCurrency(surplus)} transferred from Event Surplus directly to Main Revenue Account!`,
        'success'
      );
      if (onSuccess) onSuccess();
      onClose();
    }
  };

  const eventFormFields: FormFieldDef[] = [
    {
      name: 'title',
      label: 'Event Title',
      type: 'text',
      required: true,
      placeholder: 'e.g. Singiti Poson Lantern Parade 2026',
      colSpan: 'full',
    },
    {
      name: 'date',
      label: 'Event Date',
      type: 'date',
      required: true,
      colSpan: 'full',
    },
    {
      name: 'budget',
      label: 'Approved Budget (LKR)',
      type: 'number',
      required: true,
      placeholder: 'e.g. 120000',
    },
    {
      name: 'targetContribution',
      label: 'Target Contribution / Child (LKR)',
      type: 'number',
      required: true,
      placeholder: 'e.g. 2500',
    },
    {
      name: 'description',
      label: 'Event Description & Details',
      type: 'textarea',
      rows: 3,
      placeholder: 'Describe event activities, schedule, and expected outcomes...',
      colSpan: 'full',
    },
  ];

  if (event) {
    const surplus = Math.max(0, event.total_collected - event.total_expenses);
    return (
      <Modal isOpen={isOpen} onClose={onClose} title={event.title}>
        <div className="space-y-6 text-xs">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <span className="text-slate-500 font-bold">Preschool Event Audit</span>
            <span className="text-slate-400 font-bold font-mono">Date: {event.date}</span>
          </div>

          <p className="text-slate-600 dark:text-slate-300 font-medium leading-relaxed">{event.description}</p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-100 dark:border-slate-800">
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-bold block">Approved Budget</span>
              <span className="text-sm font-extrabold text-slate-800 dark:text-white font-mono">{formatCurrency(event.budget)}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-bold block">Parent Contributions</span>
              <span className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">{formatCurrency(event.total_collected)}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-bold block">Event Expenses</span>
              <span className="text-sm font-extrabold text-rose-600 dark:text-rose-400 font-mono">{formatCurrency(event.total_expenses)}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-bold block">Net Surplus</span>
              <span className="text-sm font-extrabold text-indigo-600 dark:text-indigo-400 font-mono">{formatCurrency(surplus)}</span>
            </div>
          </div>

          {/* Surplus Balance Transfer Box */}
          <div className="p-5 rounded-3xl bg-gradient-to-tr from-indigo-900 to-purple-900 text-white space-y-3 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-400 animate-pulse" />
                <h4 className="text-sm font-extrabold">Event Net Surplus Balance Accounting</h4>
              </div>
              {event.surplus_transferred ? (
                <span className="px-3 py-1 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  TRANSFERRED TO MAIN REVENUE
                </span>
              ) : (
                <span className="px-3 py-1 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  READY FOR TRANSFER
                </span>
              )}
            </div>

            <p className="text-[11px] text-indigo-200 leading-relaxed">
              When an event finishes with unspent funds, the remaining balance can be transferred to the institution's main revenue account as credited income.
            </p>

            {event.surplus_transferred ? (
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-300 pt-1">
                <CheckCircle2 className="w-4 h-4" /> LKR {formatCurrency(event.surplus_amount || 0)} Credited to Main Account Revenue.
              </div>
            ) : (
              <button
                type="button"
                onClick={() => handleTransferSurplus(event.id)}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer"
              >
                <ArrowUpRight className="w-4 h-4" /> Transfer Surplus ({formatCurrency(surplus)}) to Main Revenue
              </button>
            )}
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create Preschool Event & Contribution">
      <DynamicForm
        fields={eventFormFields}
        values={form}
        onChange={(name, val) => setForm((prev) => ({ ...prev, [name]: val }))}
        onSubmit={handleCreateEvent}
        onCancel={onClose}
        submitText="Create Event & Open Contributions"
        isSubmitting={isSubmitting}
      />
    </Modal>
  );
}
