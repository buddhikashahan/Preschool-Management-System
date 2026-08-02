'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { Modal } from '@/components/ui/modal';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { CustomDropdown, DropdownOption } from '@/components/ui/dropdown';
import { CustomDatePicker } from '@/components/ui/date-picker';
import { useToast } from '@/components/ui/toast-context';
import { dataService } from '@/lib/data-service';
import { Student, DocumentAttachment, Classroom, Batch } from '@/lib/types';
import { DataTable, ColumnDef } from '@/components/ui/data-table';
import { PageHeader } from '@/components/ui/page-header';
import { Badge } from '@/components/ui/badge';
import {
  Plus,
  FileText,
  Camera,
  Upload,
  Trash2,
  Search,
  Download,
  X,
  FileCheck,
  Edit,
  User,
  School,
  Eye,
  Loader2,
  Venus,
  Mars,
  Phone,
  Calendar,
  MapPin,
  Filter,
} from 'lucide-react';

const GENDER_OPTIONS: DropdownOption[] = [
  { value: 'Female', label: 'Female', icon: Venus },
  { value: 'Male', label: 'Male', icon: Mars },
];

interface StudentFormData {
  fullName: string;
  gender: string;
  birthday: string;
  classId: string;
  parentName: string;
  parentPhone: string;
  address: string;
  notes: string;
}

interface LocalPendingDoc {
  id: string;
  file: File;
  docType: string;
}

const emptyStudentForm: StudentFormData = {
  fullName: '',
  gender: '',
  birthday: '',
  classId: '',
  parentName: '',
  parentPhone: '',
  address: '',
  notes: '',
};

export default function ManagerStudentsPage() {
  const { showToast } = useToast();
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [viewingStudentProfile, setViewingStudentProfile] = useState<Student | null>(null);

  // Confirmation Dialog States
  const [confirmDeleteStudent, setConfirmDeleteStudent] = useState<Student | null>(null);
  const [docToDeleteInForm, setDocToDeleteInForm] = useState<DocumentAttachment | null>(null);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>('all');
  const [selectedBatchFilter, setSelectedBatchFilter] = useState<string>('all');

  // Form State
  const [form, setForm] = useState<StudentFormData>(emptyStudentForm);

  // Local File States
  const [selectedPhotoFile, setSelectedPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [localPendingDocs, setLocalPendingDocs] = useState<LocalPendingDoc[]>([]);
  const [existingDocs, setExistingDocs] = useState<DocumentAttachment[]>([]);
  const [removedDocUrls, setRemovedDocUrls] = useState<string[]>([]);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    const isSpecificBatch = selectedBatchFilter !== 'all';
    const [stuList, classList, batchList] = await Promise.all([
      dataService.getStudents(
        undefined,
        isSpecificBatch ? selectedBatchFilter : undefined,
        isSpecificBatch
      ),
      dataService.getClasses(),
      dataService.getBatches(),
    ]);
    setStudents(stuList);
    setClasses(classList);
    setBatches(batchList);
  }, [selectedBatchFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openAddModal = () => {
    setEditingStudent(null);
    setForm(emptyStudentForm);
    setSelectedPhotoFile(null);
    setPhotoPreview(null);
    setLocalPendingDocs([]);
    setExistingDocs([]);
    setRemovedDocUrls([]);
    setIsAddModalOpen(true);
  };

  const openEditModal = (stu: Student) => {
    setEditingStudent(stu);
    setForm({
      fullName: stu.name || '',
      gender: stu.gender || '',
      birthday: stu.birthday || '',
      classId: stu.classroom?.id || '',
      parentName: stu.parent_name || '',
      parentPhone: stu.parent_phone || '',
      address: stu.address || '',
      notes: stu.notes || '',
    });
    setSelectedPhotoFile(null);
    setPhotoPreview(stu.avatar || null);
    setLocalPendingDocs([]);
    setExistingDocs(stu.documents || []);
    setRemovedDocUrls([]);
    setIsAddModalOpen(true);
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleDocSelect = (e: React.ChangeEvent<HTMLInputElement>, docType: string = 'Student Document') => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newLocalDocs: LocalPendingDoc[] = Array.from(files).map((file) => ({
      id: `local-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      file,
      docType,
    }));

    setLocalPendingDocs((prev) => [...prev, ...newLocalDocs]);
    e.target.value = '';
  };

  const removeLocalPendingDoc = (id: string) => {
    setLocalPendingDocs((prev) => prev.filter((d) => d.id !== id));
  };

  const handleConfirmRemoveExistingDoc = async () => {
    if (!docToDeleteInForm) return;
    const docToDel = docToDeleteInForm;
    setExistingDocs((prev) => prev.filter((d) => d.id !== docToDel.id));
    if (docToDel.url) {
      setRemovedDocUrls((prev) => [...prev, docToDel.url]);
      await dataService.deleteFileFromStorage(docToDel.url, 'documents');
    }
    showToast('Document Removed', `"${docToDel.name}" removed from student record.`, 'info');
    setDocToDeleteInForm(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName) {
      showToast('Validation Error', 'Student full name is required.', 'error');
      return;
    }

    setIsSubmitting(true);

    try {
      let uploadedAvatarUrl: string | null = photoPreview;
      if (selectedPhotoFile) {
        if (editingStudent?.avatar) {
          await dataService.deleteFileFromStorage(editingStudent.avatar, 'images');
        }
        uploadedAvatarUrl = await dataService.uploadFileToStorage(selectedPhotoFile, 'images', 'profile-pics');
      }

      for (const url of removedDocUrls) {
        await dataService.deleteFileFromStorage(url, 'documents');
      }

      const newlyUploadedDocs: DocumentAttachment[] = [];
      for (const item of localPendingDocs) {
        const publicUrl = await dataService.uploadFileToStorage(item.file, 'documents', 'student-docs');
        if (publicUrl) {
          newlyUploadedDocs.push({
            id: `doc-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
            name: item.file.name,
            url: publicUrl,
            type: item.docType,
            size: `${(item.file.size / 1024).toFixed(1)} KB`,
            uploaded_at: new Date().toISOString().split('T')[0],
          });
        }
      }

      const finalDocumentList = [...existingDocs, ...newlyUploadedDocs];
      const targetClass = classes.find((c) => c.id === form.classId);

      if (editingStudent) {
        const ok = await dataService.updateStudent(editingStudent.id, {
          name: form.fullName,
          gender: form.gender,
          birthday: form.birthday,
          parent_phone: form.parentPhone,
          parent_name: form.parentName,
          address: form.address,
          notes: form.notes,
          avatar: uploadedAvatarUrl,
          documents: finalDocumentList,
          classroom: targetClass || null,
        });

        if (!ok) {
          showToast('Update Failed', 'The student record could not be saved.', 'error');
          return;
        }
        showToast('Profile Updated ✅', `Student record for ${form.fullName} saved.`, 'success');
      } else {
        const newStu = await dataService.addStudent({
          name: form.fullName,
          birthday: form.birthday,
          gender: form.gender,
          classroom_id: form.classId,
          parent_phone: form.parentPhone,
          parent_name: form.parentName,
          address: form.address,
          notes: form.notes,
          avatar: uploadedAvatarUrl || undefined,
          documents: finalDocumentList,
        });

        if (!newStu) {
          showToast('Enrollment Failed', 'Could not create student record.', 'error');
          return;
        }

        showToast('Student Enrolled! 👶', `${form.fullName} enrolled successfully.`, 'success');
      }

      await loadData();
      setIsAddModalOpen(false);
      setEditingStudent(null);
      setForm(emptyStudentForm);
      setSelectedPhotoFile(null);
      setPhotoPreview(null);
      setLocalPendingDocs([]);
      setExistingDocs([]);
      setRemovedDocUrls([]);
    } catch (error) {
      console.error('[ManagerStudentsPage] Submit exception:', error);
      showToast('Error', 'An unexpected error occurred while saving student.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteStudent = async () => {
    if (!confirmDeleteStudent) return;
    const targetStudent = confirmDeleteStudent;

    if (targetStudent.avatar) {
      await dataService.deleteFileFromStorage(targetStudent.avatar, 'images');
    }

    if (targetStudent.documents && targetStudent.documents.length > 0) {
      for (const d of targetStudent.documents) {
        if (d.url) await dataService.deleteFileFromStorage(d.url, 'documents');
      }
    }

    const ok = await dataService.deleteStudent(targetStudent.id);
    if (ok) {
      showToast('Student Removed', `${targetStudent.name} and all attached files removed.`, 'info');
      await loadData();
    } else {
      showToast('Delete Failed', 'Failed to remove student record.', 'error');
    }
    setConfirmDeleteStudent(null);
  };

  const filteredStudents = students.filter((s) => {
    const fullName = (s.name || '').toLowerCase();
    const parentPhone = (s.parent_phone || '').toLowerCase();
    const addressStr = (s.address || '').toLowerCase();
    const query = searchQuery.toLowerCase();

    const matchesSearch =
      fullName.includes(query) ||
      parentPhone.includes(query) ||
      addressStr.includes(query);
    const matchesClass = selectedClassFilter === 'all' || s.classroom?.id === selectedClassFilter;

    return matchesSearch && matchesClass;
  });

  const classDropdownOptions: DropdownOption[] = classes.map((c) => ({
    value: c.id,
    label: c.name,
    icon: School,
    description: `Location: ${c.location}`,
  }));

  const filteredClassesForDropdown = selectedBatchFilter === 'all'
    ? classes
    : classes.filter((c) => c.batch?.id === selectedBatchFilter);

  const classFilterOptions: DropdownOption[] = [
    { value: 'all', label: selectedBatchFilter === 'all' ? 'All Classrooms' : 'All Classes in Batch' },
    ...filteredClassesForDropdown.map((c) => ({
      value: c.id,
      label: c.name,
      icon: School,
      description: `Location: ${c.location}`,
    })),
  ];

  const batchFilterOptions: DropdownOption[] = [
    { value: 'all', label: 'All Batches (Active)' },
    ...batches.map((b) => ({
      value: b.id,
      label: `${b.name} ${b.status === 'completed' ? '(FINISHED)' : ''}`,
    })),
  ];

  const studentColumns: ColumnDef<Student>[] = [
    {
      key: 'name',
      header: 'Student Information',
      render: (stu) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-200 dark:border-indigo-800/80 shrink-0 flex items-center justify-center overflow-hidden shadow-xs">
            {stu.avatar ? (
              <img src={stu.avatar} alt={stu.name} className="w-full h-full object-cover" />
            ) : (
              <User className="w-5 h-5 text-indigo-500" />
            )}
          </div>
          <div>
            <div className="font-extrabold text-slate-900 dark:text-white text-sm flex items-center gap-2">
              <span>{stu.name}</span>
              {stu.status === 'graduated' && (
                <Badge variant="purple">GRADUATED</Badge>
              )}
            </div>
            <div className="text-[11px] text-slate-400">
              DOB: {stu.birthday || 'N/A'} ({stu.gender || 'N/A'})
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'classroom',
      header: 'Assigned Class & Batch',
      render: (stu) => (
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/60">
            <School className="w-3.5 h-3.5 text-indigo-500" />
            {stu.classroom?.name || 'Unassigned'}
          </span>
          {stu.classroom?.batch && (
            <div className="text-[10px] text-slate-400 mt-1 font-mono">
              Batch: {stu.classroom.batch.name}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'parent_phone',
      header: 'Parent / Guardian',
      render: (stu) => (
        <div>
          <div className="text-slate-900 dark:text-white font-bold">{stu.parent_name || 'N/A'}</div>
          <div className="text-slate-500 dark:text-slate-400 font-mono text-[11px] flex items-center gap-1 mt-0.5">
            <Phone className="w-3 h-3 text-slate-400" /> {stu.parent_phone || 'N/A'}
          </div>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        icon={School}
        title="Student Roster"
        subtitle="Manage enrolled students, profiles, documents, and view graduated batch records"
        actions={
          <button
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition-all shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Enroll New Student
          </button>
        }
      />

      <DataTable
        columns={studentColumns}
        data={filteredStudents}
        keyExtractor={(stu) => stu.id}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search by student name, parent, phone or address..."
        filterComponents={
          <>
            <div className="w-full sm:w-56">
              <CustomDropdown
                options={batchFilterOptions}
                value={selectedBatchFilter}
                onChange={(val) => {
                  setSelectedBatchFilter(val);
                  setSelectedClassFilter('all');
                }}
              />
            </div>

            <div className="w-full sm:w-52">
              <CustomDropdown
                options={classFilterOptions}
                value={selectedClassFilter}
                onChange={(val) => setSelectedClassFilter(val)}
              />
            </div>
          </>
        }
        emptyMessage="No students found matching your criteria."
        actions={(stu) => (
          <>
            <button
              onClick={() => setViewingStudentProfile(stu)}
              className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 transition-all cursor-pointer"
              title="View Student Profile & Docs"
            >
              <Eye className="w-4 h-4" />
            </button>

            <button
              onClick={() => openEditModal(stu)}
              className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 transition-all cursor-pointer"
              title="Edit Record"
            >
              <Edit className="w-4 h-4" />
            </button>

            <button
              onClick={() => setConfirmDeleteStudent(stu)}
              className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition-all cursor-pointer"
              title="Remove Student"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </>
        )}
      />

      {/* Add / Edit Student Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title={editingStudent ? `Edit Student: ${editingStudent.name}` : 'Enroll New Student'}
        maxWidth="3xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center gap-4">
            <div className="relative w-16 h-16 rounded-2xl bg-white dark:bg-slate-800 border-2 border-indigo-500 flex items-center justify-center overflow-hidden shrink-0 shadow-sm">
              {photoPreview ? (
                <img src={photoPreview} alt="Student Preview" className="w-full h-full object-cover" />
              ) : (
                <Camera className="w-6 h-6 text-indigo-400" />
              )}
            </div>
            <div className="flex-1">
              <label className="block font-bold text-slate-900 dark:text-white mb-1">
                Student Photo
              </label>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-2">
                Selecting a new photo replaces the previous image in storage on submit.
              </p>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoSelect}
                className="text-xs text-slate-500 dark:text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-indigo-600 file:text-white hover:file:bg-indigo-700 cursor-pointer"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              Student Full Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Senuri Fernando"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm font-medium focus:outline-none focus:border-indigo-500 transition-all text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
            <div>
              <CustomDropdown
                label="Gender *"
                options={GENDER_OPTIONS}
                value={form.gender}
                placeholder="Select Gender"
                onChange={(val) => setForm({ ...form, gender: val })}
              />
            </div>

            <div>
              <CustomDatePicker
                label="Date of Birth *"
                value={form.birthday}
                onChange={(val) => setForm({ ...form, birthday: val })}
                placeholder="Select birth date"
              />
            </div>

            <div>
              <CustomDropdown
                label="Classroom *"
                options={classDropdownOptions}
                value={form.classId}
                placeholder="Select Classroom"
                onChange={(val) => setForm({ ...form, classId: val })}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              Residential Address
            </label>
            <input
              type="text"
              placeholder="e.g. No. 45, Parliament Road, Rajagiriya, Colombo"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs sm:text-sm font-medium focus:outline-none focus:border-indigo-500 transition-all text-slate-900 dark:text-white"
            />
          </div>

          <div className="p-5 rounded-3xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80 space-y-4">
            <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 text-sm">
              <User className="w-4 h-4 text-indigo-600 dark:text-indigo-400" /> Parent / Guardian Contact
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Parent Full Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Kavinda Fernando"
                  value={form.parentName}
                  onChange={(e) => setForm({ ...form, parentName: e.target.value })}
                  className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs sm:text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Parent Phone Number (+94) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="+94 77 123 4567"
                  value={form.parentPhone}
                  onChange={(e) => setForm({ ...form, parentPhone: e.target.value })}
                  className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs sm:text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition-all"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              Notes / Medical Details
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Peanut allergy; Keeps inhaler..."
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs sm:text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition-all resize-none"
            />
          </div>

          <div className="pt-3 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(false)}
              className="px-4 py-2 font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-md shadow-indigo-600/20 disabled:opacity-60 flex items-center gap-2 cursor-pointer transition-all"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {isSubmitting ? 'Processing & Saving...' : editingStudent ? 'Update Student Record' : 'Complete Enrollment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Student View Modal */}
      <Modal
        isOpen={Boolean(viewingStudentProfile)}
        onClose={() => setViewingStudentProfile(null)}
        title="Student Profile & Documentation"
        maxWidth="2xl"
      >
        {viewingStudentProfile && (
          <div className="space-y-4 text-xs font-medium">
            <div className="p-4 rounded-2xl bg-slate-800/50 border border-slate-700/60 flex flex-col sm:flex-row items-center sm:items-start gap-4">
              <div className="w-16 h-16 rounded-xl bg-slate-900 border border-slate-700 shrink-0 flex items-center justify-center overflow-hidden">
                {viewingStudentProfile.avatar ? (
                  <img
                    src={viewingStudentProfile.avatar}
                    alt={viewingStudentProfile.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-8 h-8 text-slate-400" />
                )}
              </div>

              <div className="flex-1 text-center sm:text-left space-y-1.5 min-w-0">
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-white tracking-tight truncate">
                    {viewingStudentProfile.name}
                  </h3>
                  <p className="text-[11px] text-slate-400 font-mono">
                    ID: {viewingStudentProfile.id.slice(0, 8)}...
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                  <span className="inline-flex items-center gap-1.5 bg-slate-900/80 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-slate-300 border border-slate-700/50">
                    <School className="w-3.5 h-3.5 text-slate-400" />
                    {viewingStudentProfile.classroom?.name || 'Unassigned'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 bg-slate-900/80 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-slate-300 border border-slate-700/50">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {viewingStudentProfile.birthday || 'N/A'}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 bg-slate-800/40 border border-slate-700/60 rounded-xl space-y-1">
                <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                  Parent / Guardian
                </div>
                <div className="text-slate-200 font-bold text-sm">
                  {viewingStudentProfile.parent_name || 'N/A'}
                </div>
              </div>

              <div className="p-3.5 bg-slate-800/40 border border-slate-700/60 rounded-xl space-y-1">
                <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                  Phone Number
                </div>
                <div className="text-slate-200 font-mono font-bold text-sm flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  {viewingStudentProfile.parent_phone || 'N/A'}
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Student Dialog */}
      <ConfirmDialog
        isOpen={Boolean(confirmDeleteStudent)}
        onClose={() => setConfirmDeleteStudent(null)}
        onConfirm={handleDeleteStudent}
        title="Delete Student Record?"
        message={`Are you sure you want to permanently remove "${confirmDeleteStudent?.name}" and all attached documents?`}
        confirmText="Delete Record"
        variant="danger"
      />
    </div>
  );
}