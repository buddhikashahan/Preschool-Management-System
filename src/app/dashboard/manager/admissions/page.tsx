'use client';

import React, { useState, useCallback } from 'react';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { PageHeader } from '@/components/ui/page-header';
import { useToast } from '@/components/ui/toast-context';
import { dataService } from '@/lib/data-service';
import { AdmissionApplication } from '@/lib/types';
import { CheckCircle, XCircle, Phone, Mail, Calendar, ClipboardList, Search } from 'lucide-react';

type FilterStatus = 'all' | 'pending' | 'approved' | 'rejected';

export default function ManagerAdmissionsPage() {
  const { showToast } = useToast();
  const [admissions, setAdmissions] = useState<AdmissionApplication[]>([]);
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedApp, setSelectedApp] = useState<{ app: AdmissionApplication; action: 'approved' | 'rejected'; remarks: string } | null>(null);
  const [remarksInput, setRemarksInput] = useState('');

  const loadAdmissions = useCallback(async () => {
    const list = await dataService.getAdmissions();
    setAdmissions(list);
  }, []);

  React.useEffect(() => {
    loadAdmissions();
  }, [loadAdmissions]);

  const handleActionConfirm = async () => {
    if (!selectedApp) return;
    const ok = await dataService.updateAdmissionStatus(selectedApp.app.id, selectedApp.action, selectedApp.remarks || undefined);
    if (ok) {
      if (selectedApp.action === 'approved') {
        showToast('Application Approved! 🎉', `${selectedApp.app.child_name} approved for enrolment.`, 'success');
      } else {
        showToast('Application Declined', `${selectedApp.app.child_name} application was declined.`, 'info');
      }
      await loadAdmissions();
    } else {
      showToast('Action Failed', 'Could not update application status. Please try again.', 'error');
    }
    setSelectedApp(null);
    setRemarksInput('');
  };

  const filtered = admissions.filter((app) => {
    const matchStatus = filterStatus === 'all' || app.status === filterStatus;
    const matchSearch =
      app.child_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.parent_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.program_interested.toLowerCase().includes(searchQuery.toLowerCase());
    return matchStatus && matchSearch;
  });

  const counts = {
    pending: admissions.filter(a => a.status === 'pending').length,
    approved: admissions.filter(a => a.status === 'approved').length,
    rejected: admissions.filter(a => a.status === 'rejected').length,
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <PageHeader
        icon={ClipboardList}
        title="Admission Applications"
        subtitle={`Review and process incoming preschool enrolment inquiries · ${counts.pending} pending, ${counts.approved} approved, ${counts.rejected} declined`}
      />

      {/* Filters + Search */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search by child name, parent or program..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs focus:outline-none focus:border-indigo-500"
          />
        </div>
        <div className="inline-flex bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden">
          {(['all', 'pending', 'approved', 'rejected'] as FilterStatus[]).map((s) => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className={`px-4 py-2 text-xs font-bold capitalize transition-all cursor-pointer ${
                filterStatus === s
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Applications Grid */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-slate-400">
          <ClipboardList className="w-12 h-12 mb-3 opacity-30" />
          <p className="font-bold">No applications found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((app) => (
            <div
              key={app.id}
              className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col justify-between space-y-4 hover:shadow-md transition-all"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 font-mono bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded-lg">
                    {app.program_interested}
                  </span>
                  <Badge variant={app.status === 'approved' ? 'success' : app.status === 'rejected' ? 'danger' : 'warning'}>
                    {app.status.toUpperCase()}
                  </Badge>
                </div>

                <h4 className="text-base font-bold text-slate-900 dark:text-white">{app.child_name}</h4>
                <p className="text-xs text-slate-500 mt-0.5">Parent: {app.parent_name}</p>

                {app.child_birthday && (
                  <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" /> Birthday: {app.child_birthday}
                  </p>
                )}

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                  <div className="flex items-center gap-2"><Phone className="w-3.5 h-3.5 text-slate-400" /> {app.parent_phone}</div>
                  <div className="flex items-center gap-2"><Mail className="w-3.5 h-3.5 text-slate-400" /> {app.parent_email}</div>
                  {app.notes && <div className="text-slate-500 italic mt-2 p-2 bg-slate-50 dark:bg-slate-800 rounded-xl">"{app.notes}"</div>}
                </div>
              </div>

              {app.status === 'pending' && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex gap-2">
                  <button
                    onClick={() => {
                      setRemarksInput('');
                      setSelectedApp({ app, action: 'approved', remarks: '' });
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-all"
                  >
                    <CheckCircle className="w-4 h-4" /> Approve
                  </button>
                  <button
                    onClick={() => {
                      setRemarksInput('');
                      setSelectedApp({ app, action: 'rejected', remarks: '' });
                    }}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-rose-50 hover:text-rose-600 font-bold text-xs transition-all flex items-center gap-1.5"
                  >
                    <XCircle className="w-4 h-4" /> Decline
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Action Confirm Modal */}
      <Modal
        isOpen={Boolean(selectedApp)}
        onClose={() => setSelectedApp(null)}
        title={selectedApp?.action === 'approved' ? '✅ Approve Admission Application?' : '❌ Decline Application?'}
      >
        <div className="space-y-4 text-xs">
          {selectedApp && (
            <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl space-y-1">
              <div className="font-bold text-slate-900 dark:text-white">{selectedApp.app.child_name}</div>
              <div className="text-slate-500">Parent: {selectedApp.app.parent_name}</div>
              <div className="text-slate-500">Program: {selectedApp.app.program_interested}</div>
            </div>
          )}

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Remarks / Notes (Optional)
            </label>
            <textarea
              rows={3}
              placeholder={selectedApp?.action === 'approved' ? 'e.g. Welcome to Prathibha! Please complete enrolment...' : 'e.g. No vacancies at this time...'}
              value={remarksInput}
              onChange={(e) => {
                setRemarksInput(e.target.value);
                if (selectedApp) setSelectedApp({ ...selectedApp, remarks: e.target.value });
              }}
              className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl"
            />
          </div>

          <div className="flex justify-end gap-3">
            <button onClick={() => setSelectedApp(null)} className="px-4 py-2 font-bold text-slate-500">Cancel</button>
            <button
              onClick={handleActionConfirm}
              className={`px-5 py-2 rounded-xl text-white font-bold ${
                selectedApp?.action === 'approved' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
              }`}
            >
              {selectedApp?.action === 'approved' ? 'Confirm Approval' : 'Confirm Decline'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
