'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useToast } from '@/components/ui/toast-context';
import { DynamicForm, FormFieldDef } from '@/components/ui/dynamic-form';
import { PageHeader } from '@/components/ui/page-header';
import { CustomDropdown, DropdownOption } from '@/components/ui/dropdown';
import { dataService } from '@/lib/data-service';
import { Classroom, Batch, TeacherUser } from '@/lib/types';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Edit,
  Trash2,
  School,
  Calendar,
  Search,
  Filter,
  ChevronDown,
  FolderOpen,
  AlertCircle,
  UserCheck,
  CheckCircle2,
} from 'lucide-react';

const emptyClassForm = {
  name: '',
  location: '',
  max_capacity: 15,
  teacher_id: '',
  batch_id: '',
};

const emptyBatchForm = {
  name: '',
  start_date: '',
  end_date: '',
  status: 'active' as Batch['status'],
};

export default function AdminClassesAndBatchesPage() {
  const { showToast } = useToast();

  const [classes, setClasses] = useState<Classroom[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [teachers, setTeachers] = useState<TeacherUser[]>([]);

  // Accordion Expand/Collapse State
  const [expandedBatchIds, setExpandedBatchIds] = useState<Set<string>>(new Set());

  // Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'completed' | 'cancelled'>('all');
  const [teacherFilter, setTeacherFilter] = useState<string>('all');

  // Modals & Forms State
  const [isClassModalOpen, setIsClassModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<Classroom | null>(null);
  const [confirmDeleteClass, setConfirmDeleteClass] = useState<Classroom | null>(null);
  const [classForm, setClassForm] = useState(emptyClassForm);
  const [isSubmittingClass, setIsSubmittingClass] = useState(false);

  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [editingBatch, setEditingBatch] = useState<Batch | null>(null);
  const [confirmDeleteBatch, setConfirmDeleteBatch] = useState<Batch | null>(null);
  const [confirmFinishBatch, setConfirmFinishBatch] = useState<Batch | null>(null);
  const [batchForm, setBatchForm] = useState(emptyBatchForm);
  const [isSubmittingBatch, setIsSubmittingBatch] = useState(false);

  const loadData = useCallback(async () => {
    const [classList, batchList, profiles] = await Promise.all([
      dataService.getClasses(),
      dataService.getBatches(),
      dataService.getProfiles(),
    ]);
    setClasses(classList);
    setBatches(batchList);
    setTeachers(profiles.filter((p): p is TeacherUser => p.role === 'teacher'));

    // Expand all batches by default on initial load
    setExpandedBatchIds(new Set(batchList.map((b) => b.id)));
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Accordion Helpers
  const toggleBatchExpand = (batchId: string) => {
    setExpandedBatchIds((prev) => {
      const next = new Set(prev);
      if (next.has(batchId)) {
        next.delete(batchId);
      } else {
        next.add(batchId);
      }
      return next;
    });
  };

  // ── Class Handlers ────────────────────────────────────────────────────────
  const openAddClass = (defaultBatchId?: string) => {
    setEditingClass(null);
    setClassForm({
      ...emptyClassForm,
      batch_id: defaultBatchId || (batches.length > 0 ? batches[0].id : ''),
    });
    setIsClassModalOpen(true);
  };

  const openEditClass = (cls: Classroom) => {
    setEditingClass(cls);
    setClassForm({
      name: cls.name,
      location: cls.location,
      max_capacity: cls.max_capacity,
      teacher_id: cls.teacher?.id || '',
      batch_id: cls.batch?.id || '',
    });
    setIsClassModalOpen(true);
  };

  const handleClassSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!classForm.batch_id) {
      showToast('Batch Required', 'Every classroom must be assigned to an Academic Batch.', 'error');
      return;
    }

    setIsSubmittingClass(true);
    try {
      if (editingClass) {
        await dataService.updateClass(editingClass.id, {
          name: classForm.name,
          location: classForm.location,
          max_capacity: Number(classForm.max_capacity),
          teacher_id: classForm.teacher_id || undefined,
          batch_id: classForm.batch_id,
        });
        showToast('Class Updated', `${classForm.name} updated successfully.`, 'success');
      } else {
        await dataService.addClass({
          name: classForm.name,
          location: classForm.location,
          max_capacity: Number(classForm.max_capacity),
          teacher_id: classForm.teacher_id || undefined,
          batch_id: classForm.batch_id,
        });
        showToast('Class Created! 🏫', `${classForm.name} created under assigned batch.`, 'success');
      }
      await loadData();
      setIsClassModalOpen(false);
    } finally {
      setIsSubmittingClass(false);
    }
  };

  const handleClassDelete = async () => {
    if (!confirmDeleteClass) return;
    await dataService.deleteClass(confirmDeleteClass.id);
    showToast('Class Removed', `${confirmDeleteClass.name} deleted.`, 'error');
    await loadData();
    setConfirmDeleteClass(null);
  };

  // ── Batch Handlers ────────────────────────────────────────────────────────
  const openAddBatch = () => {
    setEditingBatch(null);
    setBatchForm(emptyBatchForm);
    setIsBatchModalOpen(true);
  };

  const openEditBatch = (b: Batch) => {
    setEditingBatch(b);
    setBatchForm({
      name: b.name,
      start_date: b.start_date,
      end_date: b.end_date,
      status: b.status,
    });
    setIsBatchModalOpen(true);
  };

  const handleBatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingBatch(true);
    try {
      if (editingBatch) {
        await dataService.updateBatch(editingBatch.id, batchForm);
        showToast('Batch Updated', `${batchForm.name} updated.`, 'success');
      } else {
        const newBatch = await dataService.addBatch(batchForm);
        if (newBatch) {
          setExpandedBatchIds((prev) => new Set([...prev, newBatch.id]));
        }
        showToast('Batch Created! 📅', `${batchForm.name} intake created.`, 'success');
      }
      await loadData();
      setIsBatchModalOpen(false);
    } finally {
      setIsSubmittingBatch(false);
    }
  };

  const handleFinishBatchConfirm = async () => {
    if (!confirmFinishBatch) return;
    await dataService.updateBatch(confirmFinishBatch.id, { status: 'completed' });
    showToast('Batch Marked Finished! 🎉', `"${confirmFinishBatch.name}" completed. All linked students were graduated & archived.`, 'success');
    await loadData();
    setConfirmFinishBatch(null);
  };

  const handleBatchDelete = async () => {
    if (!confirmDeleteBatch) return;
    await dataService.deleteBatch(confirmDeleteBatch.id);
    showToast('Batch Deleted', `${confirmDeleteBatch.name} removed.`, 'error');
    await loadData();
    setConfirmDeleteBatch(null);
  };

  // Metrics
  const totalCapacity = classes.reduce((s, c) => s + c.max_capacity, 0);
  const totalEnrolled = classes.reduce((s, c) => s + c.enrolled_count, 0);
  const activeBatchesCount = batches.filter((b) => b.status === 'active').length;
  const unassignedClasses = classes.filter((c) => !c.batch || !c.batch.id);

  // Filtering Logic
  const filteredBatches = batches.filter((batch) => {
    if (statusFilter !== 'all' && batch.status !== statusFilter) return false;
    const batchClasses = classes.filter((c) => c.batch?.id === batch.id);

    if (teacherFilter !== 'all') {
      const hasTeacher = batchClasses.some((c) => c.teacher?.id === teacherFilter);
      if (!hasTeacher) return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchBatchName = batch.name.toLowerCase().includes(q);
      const matchClass = batchClasses.some(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.location.toLowerCase().includes(q) ||
          (c.teacher?.full_name || '').toLowerCase().includes(q)
      );
      if (!matchBatchName && !matchClass) return false;
    }

    return true;
  });

  const statusDropdownOptions: DropdownOption<string>[] = [
    { value: 'all', label: 'All Statuses', icon: Filter },
    { value: 'active', label: 'Active Intakes Only' },
    { value: 'completed', label: 'Completed Intakes Only' },
    { value: 'cancelled', label: 'Cancelled Only' },
  ];

  const teacherDropdownOptions: DropdownOption<string>[] = [
    { value: 'all', label: 'All Teachers', icon: UserCheck },
    ...teachers.map((t) => ({
      value: t.id,
      label: t.full_name,
      description: t.email,
    })),
  ];

  const classFormFields: FormFieldDef[] = [
    {
      name: 'batch_id',
      label: 'Academic Batch',
      type: 'select',
      required: true,
      placeholder: 'Select Parent Academic Batch',
      options: batches.map((b) => ({
        value: b.id,
        label: `${b.name} (${b.status.toUpperCase()})`,
      })),
      colSpan: 'full',
    },
    {
      name: 'name',
      label: 'Classroom Name',
      type: 'text',
      required: true,
      placeholder: 'e.g. Sunshine Nursery Room 1',
      colSpan: 'full',
    },
    {
      name: 'location',
      label: 'Location / Room',
      type: 'text',
      required: true,
      placeholder: 'e.g. Room A-101 (Ground Floor)',
    },
    {
      name: 'max_capacity',
      label: 'Student Max Capacity',
      type: 'number',
      required: true,
      placeholder: '15',
    },
    {
      name: 'teacher_id',
      label: 'Assigned Teacher',
      type: 'select',
      options: [
        { value: '', label: '— Not Assigned —' },
        ...teachers.map((t) => ({ value: t.id, label: t.full_name, description: t.email })),
      ],
      colSpan: 'full',
    },
  ];

  const batchFormFields: FormFieldDef[] = [
    {
      name: 'name',
      label: 'Batch Name',
      type: 'text',
      required: true,
      placeholder: 'e.g. Batch 2025 / 2026 Academic Year',
      colSpan: 'full',
    },
    {
      name: 'start_date',
      label: 'Start Date',
      type: 'date',
    },
    {
      name: 'end_date',
      label: 'End Date',
      type: 'date',
    },
    {
      name: 'status',
      label: 'Batch Status',
      type: 'select',
      required: true,
      options: [
        { value: 'active', label: 'Active Intake' },
        { value: 'completed', label: 'Finished / Graduated' },
        { value: 'cancelled', label: 'Cancelled' },
      ],
      colSpan: 'full',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Container */}
      <PageHeader
        icon={School}
        title="Classes & Academic Batches"
        subtitle="Manage academic intakes, assigned classrooms, student capacities, and graduate completed batches"
        actions={
          <button
            onClick={openAddBatch}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition-all shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Create Academic Batch
          </button>
        }
      />

      {/* Metrics Overview Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Academic Batches', value: batches.length, color: 'text-indigo-600 dark:text-indigo-400', bg: 'bg-indigo-50 dark:bg-indigo-950/30' },
          { label: 'Active Intakes', value: activeBatchesCount, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-950/30' },
          { label: 'Total Classrooms', value: classes.length, color: 'text-indigo-600 dark:text-indigo-400', bg: 'bg-indigo-50 dark:bg-indigo-950/30' },
          { label: 'Occupancy Rate', value: `${totalCapacity > 0 ? Math.round((totalEnrolled / totalCapacity) * 100) : 0}%`, color: 'text-rose-600 dark:text-rose-400', bg: 'bg-rose-50 dark:bg-rose-950/30' },
        ].map((s) => (
          <div key={s.label} className={`${s.bg} p-4 rounded-2xl border border-slate-100 dark:border-slate-800`}>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{s.label}</div>
            <div className={`text-2xl font-extrabold ${s.color} mt-1`}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search batch, class, or location..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-semibold text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 shadow-sm"
          />
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
          <div className="w-full sm:w-56">
            <CustomDropdown
              options={statusDropdownOptions}
              value={statusFilter}
              onChange={(val) => setStatusFilter(val as any)}
              placeholder="Filter by Status"
            />
          </div>

          <div className="w-full sm:w-60">
            <CustomDropdown
              options={teacherDropdownOptions}
              value={teacherFilter}
              onChange={(val) => setTeacherFilter(val)}
              placeholder="Filter by Teacher"
            />
          </div>
        </div>
      </div>

      {/* BATCH ACCORDION LIST */}
      <div className="space-y-4">
        {filteredBatches.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 text-center p-6 space-y-3">
            <Calendar className="w-12 h-12 text-slate-300 dark:text-slate-700" />
            <div>
              <h3 className="font-extrabold text-slate-800 dark:text-white text-base">
                No Matching Batches Found
              </h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm">
                Try adjusting your search query or filter criteria.
              </p>
            </div>
            <button
              onClick={openAddBatch}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer mt-2"
            >
              <Plus className="w-4 h-4" /> Create Academic Batch
            </button>
          </div>
        ) : (
          filteredBatches.map((batch) => {
            const isExpanded = expandedBatchIds.has(batch.id);
            const batchClasses = classes.filter((c) => c.batch?.id === batch.id);

            const displayClasses = batchClasses.filter((c) => {
              if (teacherFilter !== 'all' && c.teacher?.id !== teacherFilter) return false;
              if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                const matchName = c.name.toLowerCase().includes(q);
                const matchLoc = c.location.toLowerCase().includes(q);
                const matchTeacher = (c.teacher?.full_name || '').toLowerCase().includes(q);
                const matchBatch = batch.name.toLowerCase().includes(q);
                if (!matchName && !matchLoc && !matchTeacher && !matchBatch) return false;
              }
              return true;
            });

            return (
              <div
                key={batch.id}
                className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden transition-all"
              >
                {/* Accordion Batch Header */}
                <div
                  onClick={() => toggleBatchExpand(batch.id)}
                  className="p-5 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer hover:bg-slate-100/60 dark:hover:bg-slate-800/80 transition-colors select-none"
                >
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleBatchExpand(batch.id);
                      }}
                      className="p-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-indigo-600 transition-colors shrink-0"
                    >
                      <motion.div
                        animate={{ rotate: isExpanded ? 180 : 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <ChevronDown className="w-4 h-4" />
                      </motion.div>
                    </button>

                    <div className="flex items-center gap-2.5">
                      <span className="p-2 rounded-xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 shrink-0">
                        <Calendar className="w-5 h-5" />
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                            {batch.name}
                          </h2>
                          <Badge
                            variant={
                              batch.status === 'active'
                                ? 'success'
                                : batch.status === 'completed'
                                ? 'purple'
                                : 'danger'
                            }
                          >
                            {batch.status === 'completed' ? 'FINISHED / GRADUATED' : batch.status.toUpperCase()}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-slate-400 mt-0.5 font-medium">
                          <span>📅 {batch.start_date || 'N/A'} — {batch.end_date || 'N/A'}</span>
                          <span>•</span>
                          <span className="text-indigo-600 dark:text-indigo-400 font-bold">
                            {batchClasses.length} Classroom{batchClasses.length === 1 ? '' : 's'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Batch Actions Toolbar */}
                  <div
                    className="flex items-center gap-2 shrink-0 self-end sm:self-auto"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {batch.status === 'active' && (
                      <button
                        onClick={() => setConfirmFinishBatch(batch)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 hover:bg-purple-100 border border-purple-200 dark:border-purple-800 font-bold text-xs transition-all cursor-pointer shadow-2xs"
                        title="Mark Batch Finished and Graduate Enrolled Students"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Finish Batch
                      </button>
                    )}

                    <button
                      onClick={() => openAddClass(batch.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200/60 dark:border-indigo-800/60 font-bold text-xs transition-all cursor-pointer shadow-2xs"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Class
                    </button>
                    <button
                      onClick={() => openEditBatch(batch)}
                      className="p-2 rounded-xl text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors cursor-pointer"
                      title="Edit Batch Details"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setConfirmDeleteBatch(batch)}
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                      title="Delete Academic Batch"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Animated Accordion Content */}
                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      key="accordion-content"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: 'easeInOut' }}
                      className="overflow-hidden"
                    >
                      <div className="p-5 border-t border-slate-100 dark:border-slate-800/50 bg-white dark:bg-slate-900">
                        {displayClasses.length === 0 ? (
                          <div className="p-6 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800 text-center space-y-3">
                            <FolderOpen className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto" />
                            <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                              No classrooms created under "{batch.name}" yet.
                            </p>
                            <button
                              onClick={() => openAddClass(batch.id)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 font-bold text-xs border border-indigo-200/60 dark:border-indigo-800/60 transition-all cursor-pointer shadow-2xs"
                            >
                              <Plus className="w-3.5 h-3.5" /> Create Classroom for this Batch
                            </button>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {displayClasses.map((cls) => {
                              const occupancy = cls.max_capacity > 0 ? (cls.enrolled_count / cls.max_capacity) * 100 : 0;
                              const isNearFull = occupancy >= 80;
                              const isFull = occupancy >= 100;

                              return (
                                <div
                                  key={cls.id}
                                  className="p-5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 space-y-3 hover:border-indigo-400 dark:hover:border-indigo-700 transition-all shadow-2xs"
                                >
                                  <div className="flex items-start justify-between">
                                    <div>
                                      <h3 className="font-extrabold text-slate-900 dark:text-white text-sm">
                                        {cls.name}
                                      </h3>
                                      <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 mt-1">
                                        📍 {cls.location}
                                      </span>
                                    </div>

                                    <div className="flex items-center gap-1 shrink-0">
                                      <button
                                        onClick={() => openEditClass(cls)}
                                        className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors cursor-pointer"
                                        title="Edit Class"
                                      >
                                        <Edit className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        onClick={() => setConfirmDeleteClass(cls)}
                                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                                        title="Delete Class"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>

                                  <div className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                                    <div className="flex justify-between">
                                      <span className="text-slate-400">Teacher:</span>
                                      <span className="font-bold text-indigo-600 dark:text-indigo-400">
                                        {cls.teacher?.full_name || 'Not Assigned'}
                                      </span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-slate-400">Enrolment:</span>
                                      <span
                                        className={`font-bold ${
                                          isFull ? 'text-rose-600' : isNearFull ? 'text-amber-600' : 'text-emerald-600'
                                        }`}
                                      >
                                        {cls.enrolled_count} / {cls.max_capacity} Students
                                      </span>
                                    </div>
                                  </div>

                                  <div>
                                    <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                                      <div
                                        className={`h-full rounded-full transition-all ${
                                          isFull ? 'bg-rose-500' : isNearFull ? 'bg-amber-500' : 'bg-indigo-600'
                                        }`}
                                        style={{ width: `${Math.min(occupancy, 100)}%` }}
                                      />
                                    </div>
                                    <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                                      <span>Capacity Used</span>
                                      <span className="font-bold">{Math.round(occupancy)}%</span>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })
        )}
      </div>

      {/* ── MODALS & DIALOGS ──────────────────────────────────────────────────────────── */}
      {/* Class Modal */}
      <Modal
        isOpen={isClassModalOpen}
        onClose={() => setIsClassModalOpen(false)}
        title={editingClass ? `Edit Classroom: ${editingClass.name}` : 'Add New Classroom'}
      >
        <DynamicForm
          fields={classFormFields}
          values={classForm}
          onChange={(name, val) => setClassForm((prev) => ({ ...prev, [name]: val }))}
          onSubmit={handleClassSubmit}
          onCancel={() => setIsClassModalOpen(false)}
          submitText={editingClass ? 'Update Classroom' : 'Create Classroom'}
          isSubmitting={isSubmittingClass}
        />
      </Modal>

      {/* Batch Modal */}
      <Modal
        isOpen={isBatchModalOpen}
        onClose={() => setIsBatchModalOpen(false)}
        title={editingBatch ? `Edit Batch: ${editingBatch.name}` : 'Create Academic Batch'}
      >
        <DynamicForm
          fields={batchFormFields}
          values={batchForm}
          onChange={(name, val) => setBatchForm((prev) => ({ ...prev, [name]: val }))}
          onSubmit={handleBatchSubmit}
          onCancel={() => setIsBatchModalOpen(false)}
          submitText={editingBatch ? 'Update Batch' : 'Create Batch'}
          isSubmitting={isSubmittingBatch}
        />
      </Modal>

      {/* Finish Batch Confirm Dialog */}
      <ConfirmDialog
        isOpen={Boolean(confirmFinishBatch)}
        onClose={() => setConfirmFinishBatch(null)}
        onConfirm={handleFinishBatchConfirm}
        title="Mark Batch as Finished & Graduate Students?"
        message={`Are you sure you want to set "${confirmFinishBatch?.name}" as FINISHED? All classrooms and enrolled students in this batch will be marked as graduated and hidden from active system rosters.`}
        confirmText="Finish & Graduate Batch"
        variant="info"
      />

      {/* Delete Class Dialog */}
      <ConfirmDialog
        isOpen={Boolean(confirmDeleteClass)}
        onClose={() => setConfirmDeleteClass(null)}
        onConfirm={handleClassDelete}
        title="Delete Classroom?"
        message={`This will permanently remove "${confirmDeleteClass?.name}". Students in this class will need to be reassigned.`}
        confirmText="Delete Class"
        variant="danger"
      />

      {/* Delete Batch Dialog */}
      <ConfirmDialog
        isOpen={Boolean(confirmDeleteBatch)}
        onClose={() => setConfirmDeleteBatch(null)}
        onConfirm={handleBatchDelete}
        title="Delete Academic Batch?"
        message={`This will permanently remove academic batch "${confirmDeleteBatch?.name}".`}
        confirmText="Delete Batch"
        variant="danger"
      />
    </div>
  );
}
