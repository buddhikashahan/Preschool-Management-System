'use client';

import React, { useState } from 'react';
import { Modal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast-context';
import { dataService } from '@/lib/data-service';
import { MessageSquare, Send, Smartphone, ShieldCheck, CheckCircle2 } from 'lucide-react';

interface SMSModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultRecipientName?: string;
  defaultPhone?: string;
}

const TEMPLATES = [
  {
    name: 'Daily Attendance Check-in',
    content: '[Prathibha PMS] {CHILD_NAME} arrived safely at preschool campus and checked in at {TIME}. Have a great day!',
  },
  {
    name: 'Fee Invoice Reminder Notice',
    content: '[Prathibha PMS] Dear Parent, Term tuition invoice #{INVOICE_NO} for LKR {AMOUNT} is due on {DUE_DATE}. Pay online via parent portal.',
  },
  {
    name: 'Preschool Event & Concert Contribution',
    content: '[Prathibha PMS] Contribution request for {EVENT_NAME}. Target per child: LKR {AMOUNT}. Please check event portal.',
  },
  {
    name: 'Emergency Preschool Announcement',
    content: '[Prathibha PMS URGENT] Preschool will close early at 12:30 PM today due to weather. Please arrange prompt pickup.',
  },
];

export function SMSModal({ isOpen, onClose, defaultRecipientName, defaultPhone }: SMSModalProps) {
  const { showToast } = useToast();
  const [gateway, setGateway] = useState<'Dialog SMS' | 'Mobitel SMS'>('Dialog SMS');
  const [recipientName, setRecipientName] = useState(defaultRecipientName || 'Kavinda Fernando');
  const [phone, setPhone] = useState(defaultPhone || '+94 70 333 8888');
  const [templateName, setTemplateName] = useState(TEMPLATES[0].name);
  const [message, setMessage] = useState(
    TEMPLATES[0].content
      .replace('{CHILD_NAME}', 'Senuri Fernando')
      .replace('{TIME}', new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))
  );
  const [isSending, setIsSending] = useState(false);

  const handleTemplateChange = (tplName: string) => {
    setTemplateName(tplName);
    const found = TEMPLATES.find((t) => t.name === tplName);
    if (found) {
      setMessage(
        found.content
          .replace('{CHILD_NAME}', 'Senuri Fernando')
          .replace('{TIME}', new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))
          .replace('{INVOICE_NO}', 'INV-2026-0089')
          .replace('{AMOUNT}', '45,000')
          .replace('{DUE_DATE}', '05 Aug 2026')
          .replace('{EVENT_NAME}', 'Annual Concert 2026')
      );
    }
  };

  const handleSendSMS = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone || !message) return;

    setIsSending(true);
    setTimeout(async () => {
      await dataService.sendSMS(recipientName, 1, message);
      setIsSending(false);
      showToast('SMS Dispatched! 📲', `Sent via ${gateway} Gateway to ${phone}`, 'success');
      onClose();
    }, 600);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Dialog / Mobitel SMS Gateway Dispatcher">
      <form onSubmit={handleSendSMS} className="space-y-4 text-xs">
        {/* Gateway Selection */}
        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">Select Telecom SMS Gateway</label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setGateway('Dialog SMS')}
              className={`p-3 rounded-2xl font-bold flex items-center justify-between border transition-all ${
                gateway === 'Dialog SMS'
                  ? 'bg-rose-50 border-rose-500 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              <span className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-rose-600" /> Dialog Enterprise SMS
              </span>
              {gateway === 'Dialog SMS' && <CheckCircle2 className="w-4 h-4 text-rose-600" />}
            </button>

            <button
              type="button"
              onClick={() => setGateway('Mobitel SMS')}
              className={`p-3 rounded-2xl font-bold flex items-center justify-between border transition-all ${
                gateway === 'Mobitel SMS'
                  ? 'bg-blue-50 border-blue-500 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              <span className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-blue-600" /> Mobitel Bulk SMS
              </span>
              {gateway === 'Mobitel SMS' && <CheckCircle2 className="w-4 h-4 text-blue-600" />}
            </button>
          </div>
        </div>

        {/* Recipient Details */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Parent / Recipient Name</label>
            <input
              type="text"
              required
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Phone Number (+94)</label>
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl font-mono"
            />
          </div>
        </div>

        {/* Template Selector */}
        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">SMS Template</label>
          <select
            value={templateName}
            onChange={(e) => handleTemplateChange(e.target.value)}
            className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl font-semibold"
          >
            {TEMPLATES.map((t) => (
              <option key={t.name} value={t.name}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        {/* SMS Preview */}
        <div>
          <div className="flex justify-between items-center mb-1">
            <label className="block font-bold text-slate-700 dark:text-slate-300">Message Content</label>
            <span className="text-[10px] text-slate-400 font-mono">{message.length} chars (1 SMS segment)</span>
          </div>
          <textarea
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full p-3 bg-slate-900 text-emerald-400 font-mono border border-slate-700 rounded-xl text-xs"
          />
        </div>

        <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-between text-[11px] text-slate-500">
          <span className="flex items-center gap-1.5 font-bold">
            <ShieldCheck className="w-4 h-4 text-emerald-600" /> Sri Lanka Telecommunications Regulatory Security
          </span>
          <span>Mask ID: PRATHIBHA</span>
        </div>

        {/* Submit */}
        <div className="pt-2 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 font-bold text-slate-500">
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSending}
            className="px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center gap-2 shadow-md transition-all disabled:opacity-50"
          >
            <Send className="w-4 h-4" /> {isSending ? 'Dispatching SMS...' : `Send via ${gateway}`}
          </button>
        </div>
      </form>
    </Modal>
  );
}
