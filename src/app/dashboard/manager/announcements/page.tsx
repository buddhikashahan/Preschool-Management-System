'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { CustomDropdown, DropdownOption } from '@/components/ui/dropdown';
import { PageHeader } from '@/components/ui/page-header';
import { useToast } from '@/components/ui/toast-context';
import { dataService } from '@/lib/data-service';
import { Announcement, Batch, Classroom } from '@/lib/types';
import {
  Plus,
  Edit,
  Trash2,
  Users,
  Megaphone,
  School,
  Calendar,
  Search,
  User,
  GraduationCap,
  Loader2,
  CheckCircle2,
} from 'lucide-react';

const AUDIENCE_OPTIONS: DropdownOption[] = [
  { value: 'all', label: 'All Staff & Parents', icon: Users, description: 'Broadcast notice to everyone in school' },
  { value: 'parents', label: 'Parents Only', icon: User, description: 'Target enrolled parents' },
  { value: 'teachers', label: 'Teachers & Staff Only', icon: GraduationCap, description: 'Target teaching and admin staff' },
  { value: 'management', label: 'Management Only', icon: School, description: 'Target management team' },
  { value: 'batch', label: 'Specific Batch', icon: Calendar, description: 'Target students/parents in a specific batch' },
  { value: 'class', label: 'Specific Classroom', icon: School, description: 'Target students/parents in a specific classroom' },
];

const AUDIENCE_FILTER_OPTIONS: DropdownOption[] = [
  { value: 'all_audiences', label: 'All Target Audiences' },
  ...AUDIENCE_OPTIONS,
];

interface AnnouncementFormData {
  title: string;
  content: string;
  target_audience: string;
  target_batch_id: string;
  target_class_id: string;
}

const emptyForm: AnnouncementFormData = {
  title: '',
  content: '',
  target_audience: 'all',
  target_batch_id: '',
  target_class_id: '',
};

export default function ManagerAnnouncementsPage() {
  const { showToast } = useToast();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [classes, setClasses] = useState<Classroom[]>([]);

  // Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [audienceFilter, setAudienceFilter] = useState('all_audiences');
  const [batchFilter, setBatchFilter] = useState('all');
  const [classFilter, setClassFilter] = useState('all');

  // Modal & Form States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<Announcement | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Announcement | null>(null);
  const [form, setForm] = useState<AnnouncementFormData>(emptyForm);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [ancList, batchList, classList] = await Promise.all([
        dataService.getAnnouncements(),
        dataService.getBatches(),
        dataService.getClasses(),
      ]);
      setAnnouncements(ancList);
      setBatches(batchList);
      setClasses(classList);
    } catch (err) {
      console.error('[AnnouncementsPage] Error loading data:', err);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openAdd = () => {
    setEditingAnnouncement(null);
    setForm(emptyForm);
    setIsModalOpen(true);
  };

  const openEdit = (anc: Announcement) => {
    setEditingAnnouncement(anc);
    setForm({
      title: anc.title || '',
      content: anc.content || '',
      target_audience: anc.target_audience || 'all',
      target_batch_id: anc.target_batch_id || anc.target_batch?.id || '',
      target_class_id: anc.target_class_id || anc.target_class?.id || '',
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) {
      showToast('Validation Error', 'Please fill in announcement title and message content.', 'error');
      return;
    }

    if (form.target_audience === 'batch' && !form.target_batch_id) {
      showToast('Validation Error', 'Please select a target batch.', 'error');
      return;
    }

    if (form.target_audience === 'class' && !form.target_class_id) {
      showToast('Validation Error', 'Please select a target classroom.', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingAnnouncement) {
        await dataService.updateAnnouncement(editingAnnouncement.id, {
          title: form.title,
          content: form.content,
          target_audience: form.target_audience,
          target_batch_id: form.target_audience === 'batch' ? form.target_batch_id : null,
          target_class_id: form.target_audience === 'class' ? form.target_class_id : null,
        });
        showToast('Announcement Updated ✅', `"${form.title}" updated successfully.`, 'success');
      } else {
        await dataService.addAnnouncement({
          title: form.title,
          content: form.content,
          target_audience: form.target_audience,
          target_batch_id: form.target_audience === 'batch' ? form.target_batch_id : null,
          target_class_id: form.target_audience === 'class' ? form.target_class_id : null,
          author: {
            id: 'usr-mgr',
            email: 'manager@prathibha.lk',
            full_name: 'Management Team',
            role: 'manager',
            phone: '',
            avatar_url: '',
          },
        });
        showToast('Announcement Published! 🔔', `"${form.title}" broadcasted successfully.`, 'success');
      }
      await loadData();
      setIsModalOpen(false);
      setForm(emptyForm);
      setEditingAnnouncement(null);
    } catch (err: any) {
      showToast('Error', err.message || 'Failed to save announcement.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    await dataService.deleteAnnouncement(confirmDelete.id);
    showToast('Announcement Deleted', `"${confirmDelete.title}" removed from board.`, 'info');
    await loadData();
    setConfirmDelete(null);
  };

  // Filtered Announcements
  const filteredAnnouncements = announcements.filter((anc) => {
    const q = searchQuery.toLowerCase();
    const matchSearch =
      (anc.title || '').toLowerCase().includes(q) ||
      (anc.content || '').toLowerCase().includes(q);

    const matchAudience =
      audienceFilter === 'all_audiences' || anc.target_audience === audienceFilter;

    const matchBatch =
      batchFilter === 'all' ||
      anc.target_batch_id === batchFilter ||
      anc.target_batch?.id === batchFilter;

    const matchClass =
      classFilter === 'all' ||
      anc.target_class_id === classFilter ||
      anc.target_class?.id === classFilter;

    return matchSearch && matchAudience && matchBatch && matchClass;
  });

  const batchDropdownOptions: DropdownOption[] = [
    { value: '', label: '-- Select Target Batch --' },
    ...batches.map((b) => ({
      value: b.id,
      label: b.name,
      icon: Calendar,
      description: `Status: ${b.status}`,
    })),
  ];

  const classDropdownOptions: DropdownOption[] = [
    { value: '', label: '-- Select Target Classroom --' },
    ...classes.map((c) => ({
      value: c.id,
      label: c.name,
      icon: School,
      description: `Location: ${c.location}`,
    })),
  ];

  const batchFilterDropdownOptions: DropdownOption[] = [
    { value: 'all', label: 'All Batches' },
    ...batches.map((b) => ({ value: b.id, label: b.name, icon: Calendar })),
  ];

  const classFilterDropdownOptions: DropdownOption[] = [
    { value: 'all', label: 'All Classrooms' },
    ...classes.map((c) => ({ value: c.id, label: c.name, icon: School })),
  ];

  const renderAudienceBadge = (anc: Announcement) => {
    switch (anc.target_audience) {
      case 'batch':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-purple-50 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 border border-purple-200/80 dark:border-purple-800/80">
            <Calendar className="w-3.5 h-3.5 text-purple-500" />
            Batch: {anc.target_batch?.name || batches.find((b) => b.id === anc.target_batch_id)?.name || 'Specific Batch'}
          </span>
        );
      case 'class':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/80">
            <School className="w-3.5 h-3.5 text-indigo-500" />
            Class: {anc.target_class?.name || classes.find((c) => c.id === anc.target_class_id)?.name || 'Specific Classroom'}
          </span>
        );
      case 'parents':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/80">
            <User className="w-3.5 h-3.5 text-emerald-500" /> Parents Only
          </span>
        );
      case 'teachers':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/80">
            <GraduationCap className="w-3.5 h-3.5 text-amber-500" /> Teachers &amp; Staff Only
          </span>
        );
      case 'management':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-50 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/80">
            <School className="w-3.5 h-3.5 text-blue-500" /> Management Only
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
            <Users className="w-3.5 h-3.5 text-slate-500" /> All Staff &amp; Parents
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Container */}
      <PageHeader
        icon={Megaphone}
        title="Notice Board & Announcements"
        subtitle="Broadcast notices, emergency alerts, and updates to staff, parents, batches or classrooms"
        actions={
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-amber-600 hover:bg-amber-700 active:scale-95 text-white font-bold text-xs shadow-md shadow-amber-600/20 transition-all shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Publish Announcement
          </button>
        }
      />

      {/* Filter & Search Bar Console */}
      <div className="p-4 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          {/* Search Input */}
          <div className="sm:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search announcement title or message..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-2xl text-xs font-medium focus:outline-none focus:border-amber-500 transition-all text-slate-900 dark:text-white"
            />
          </div>

          {/* Audience Filter */}
          <div className="sm:col-span-3">
            <CustomDropdown
              options={AUDIENCE_FILTER_OPTIONS}
              value={audienceFilter}
              onChange={(val) => setAudienceFilter(val)}
            />
          </div>

          {/* Batch Filter */}
          <div className="sm:col-span-3">
            <CustomDropdown
              options={batchFilterDropdownOptions}
              value={batchFilter}
              onChange={(val) => setBatchFilter(val)}
            />
          </div>

          {/* Class Filter */}
          <div className="sm:col-span-2">
            <CustomDropdown
              options={classFilterDropdownOptions}
              value={classFilter}
              onChange={(val) => setClassFilter(val)}
            />
          </div>
        </div>
      </div>

      {/* Announcements Cards Feed */}
      {filteredAnnouncements.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-400">
          <Megaphone className="w-12 h-12 mb-3 opacity-30 text-amber-500" />
          <p className="font-bold text-sm text-slate-700 dark:text-slate-300">No announcements match your search filters.</p>
          <p className="text-xs text-slate-400 mt-1">Try adjusting your query or click "Publish Announcement" to create a new notice.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredAnnouncements.map((anc) => (
            <div
              key={anc.id}
              className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  {renderAudienceBadge(anc)}
                  <span className="text-[11px] font-mono text-slate-400">
                    Published: {anc.created_at ? new Date(anc.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'Recent'}
                  </span>
                </div>

                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                    {anc.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed whitespace-pre-wrap font-medium">
                    {anc.content}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-slate-400">
                  <div className="w-6 h-6 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-600 flex items-center justify-center font-bold text-[10px]">
                    {anc.author?.full_name?.charAt(0) || 'M'}
                  </div>
                  <span className="font-semibold text-slate-600 dark:text-slate-400">
                    Author: {anc.author?.full_name || 'Management'}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => openEdit(anc)}
                    className="p-2 rounded-xl text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors cursor-pointer"
                    title="Edit Announcement"
                  >
                    <Edit className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => setConfirmDelete(anc)}
                    className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                    title="Delete Announcement"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Announcement Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingAnnouncement ? `Edit Announcement: "${editingAnnouncement.title}"` : 'Publish New Announcement'}
        maxWidth="2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs font-medium">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              Announcement Title *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. School Re-opening & Avurudu Festival Celebrations"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm font-medium focus:outline-none focus:border-amber-500 transition-all text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              Message Content *
            </label>
            <textarea
              rows={4}
              required
              placeholder="Type your official notice or announcement message here..."
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs sm:text-sm font-medium focus:outline-none focus:border-amber-500 transition-all text-slate-900 dark:text-white resize-none"
            />
          </div>

          {/* Audience Selection */}
          <div className="space-y-3 p-4 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/60">
            <div>
              <CustomDropdown
                label="Target Audience *"
                options={AUDIENCE_OPTIONS}
                value={form.target_audience}
                placeholder="Select Target Audience"
                onChange={(val) => setForm({ ...form, target_audience: val })}
              />
            </div>

            {/* Sub-selector for Specific Batch */}
            {form.target_audience === 'batch' && (
              <div>
                <CustomDropdown
                  label="Select Specific Target Batch *"
                  options={batchDropdownOptions}
                  value={form.target_batch_id}
                  placeholder="Select Target Batch"
                  onChange={(val) => setForm({ ...form, target_batch_id: val })}
                />
              </div>
            )}

            {/* Sub-selector for Specific Classroom */}
            {form.target_audience === 'class' && (
              <div>
                <CustomDropdown
                  label="Select Specific Target Classroom *"
                  options={classDropdownOptions}
                  value={form.target_class_id}
                  placeholder="Select Target Classroom"
                  onChange={(val) => setForm({ ...form, target_class_id: val })}
                />
              </div>
            )}
          </div>

          <div className="pt-3 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold shadow-md shadow-amber-600/20 disabled:opacity-60 flex items-center gap-2 cursor-pointer transition-all"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {isSubmitting ? 'Publishing...' : editingAnnouncement ? 'Update Announcement' : 'Publish Announcement'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
        title="Delete Announcement?"
        message={`Are you sure you want to delete "${confirmDelete?.title}"? It will be removed from all notice boards.`}
        confirmText="Delete Notice"
        variant="danger"
      />
    </div>
  );
}
