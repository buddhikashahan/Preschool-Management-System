'use client';

import React, { useState, useCallback, useEffect, useTransition } from 'react';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { CustomDropdown, DropdownOption } from '@/components/ui/dropdown';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useToast } from '@/components/ui/toast-context';
import { DataTable, ColumnDef } from '@/components/ui/data-table';
import { DynamicForm, FormFieldDef } from '@/components/ui/dynamic-form';
import { PageHeader } from '@/components/ui/page-header';
import {
  Plus,
  Edit,
  Trash2,
  Key,
  User,
  Shield,
  Loader2,
  Mail,
  Phone,
  Briefcase,
  Camera,
  School,
  Users,
} from 'lucide-react';
import { dataService } from '@/lib/data-service';
import { UserProfile, UserRole, Classroom, Student } from '@/lib/types';

interface UserFormData {
  title: string;
  name: string;
  email: string;
  password?: string;
  role: string;
  phone: string;
  nic: string;
  address: string;
  language_preference: string;
  assignedClass?: string;
  linked_student_ids?: string;
}

const TITLE_OPTIONS: DropdownOption[] = [
  { value: 'Mr', label: 'Mr.' },
  { value: 'Mrs', label: 'Mrs.' },
  { value: 'Ms', label: 'Ms.' },
  { value: 'Dr', label: 'Dr.' },
];

const LANGUAGE_OPTIONS: DropdownOption[] = [
  { value: 'English', label: 'English' },
  { value: 'Sinhala', label: 'Sinhala' },
  { value: 'Tamil', label: 'Tamil' },
];

const ROLE_OPTIONS: DropdownOption[] = [
  { value: 'teacher', label: 'Classroom Teacher', icon: User },
  { value: 'manager', label: 'Branch Manager', icon: Briefcase },
  { value: 'admin', label: 'System Administrator', icon: Shield },
  { value: 'parent', label: 'Parent Account', icon: User },
];

const ROLE_FILTER_OPTIONS: DropdownOption[] = [
  { value: 'all', label: 'All Roles' },
  ...ROLE_OPTIONS,
];

const emptyForm: UserFormData = {
  title: 'Mr',
  name: '',
  email: '',
  password: '',
  role: 'teacher',
  phone: '',
  nic: '',
  address: '',
  language_preference: 'English',
  assignedClass: '',
  linked_student_ids: '',
};

export default function AdminUsersPage() {
  const { showToast } = useToast();
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<string>('all');

  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [confirmDeleteUser, setConfirmDeleteUser] = useState<UserProfile | null>(null);
  const [resetPasswordUser, setResetPasswordUser] = useState<UserProfile | null>(null);
  const [newPassword, setNewPassword] = useState('');

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const [form, setForm] = useState<UserFormData>(emptyForm);
  const [isSubmitting, startSubmittingTransition] = useTransition();

  const loadData = useCallback(async () => {
    try {
      const [profiles, clsList, stuList] = await Promise.all([
        dataService.getProfiles(),
        dataService.getClasses(),
        dataService.getStudents(),
      ]);
      setUsersList(profiles || []);
      setClassrooms(clsList || []);
      setStudents(stuList || []);
    } catch (err) {
      console.error('[AdminUsersPage] Error loading data:', err);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const openAdd = () => {
    setEditingUser(null);
    setForm(emptyForm);
    setPhotoFile(null);
    setPhotoPreview(null);
    setIsAddUserOpen(true);
  };

  const openEdit = (u: UserProfile) => {
    setEditingUser(u);
    const teacherClasses = (u as any).assignedClasses || (u as any).assigned_classes || [];
    const classVal = Array.isArray(teacherClasses) && teacherClasses.length > 0
      ? teacherClasses.join(', ')
      : (u as any).assignedClass || (u as any).assigned_class || '';

    setForm({
      title: u.title || 'Mr',
      name: u.full_name || '',
      email: u.email || '',
      password: '',
      role: u.role || 'teacher',
      phone: u.phone || '',
      nic: u.nic_no || '',
      address: u.address || '',
      language_preference: u.language_preference || 'English',
      assignedClass: classVal,
      linked_student_ids: Array.isArray((u as any).linked_student_ids)
        ? (u as any).linked_student_ids[0] || ''
        : '',
    });
    setPhotoFile(null);
    setPhotoPreview(u.avatar_url || null);
    setIsAddUserOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.name || !form.role) {
      showToast('Validation Error', 'Please complete all required fields.', 'error');
      return;
    }

    if (!editingUser && (!form.email || !form.password)) {
      showToast('Validation Error', 'Email and initial password are required for new accounts.', 'error');
      return;
    }

    startSubmittingTransition(async () => {
      try {
        let avatar_url = editingUser?.avatar_url || '';
        if (photoFile) {
          avatar_url = await dataService.processAvatarFile(photoFile);
        }

        const payloadUpdates: any = {
          full_name: form.name,
          email: form.email,
          phone: form.phone,
          role: form.role as UserRole,
          title: form.title,
          nic_no: form.nic,
          address: form.address,
          language_preference: form.language_preference,
          avatar_url,
        };

        if (form.role === 'teacher') {
          const selectedClasses = form.assignedClass
            ? form.assignedClass.split(',').map((c) => c.trim()).filter(Boolean)
            : [];
          payloadUpdates.assigned_classes = selectedClasses;
          payloadUpdates.assignedClass = selectedClasses[0] || null;
        } else if (form.role === 'parent') {
          payloadUpdates.linked_student_ids = form.linked_student_ids ? [form.linked_student_ids] : [];
        }

        if (editingUser) {
          const ok = await dataService.updateUserProfile(editingUser.id, payloadUpdates);
          if (ok) {
            showToast('Account Updated ✅', `${form.name}'s profile saved successfully.`, 'success');
          } else {
            showToast('Update Failed', 'Could not save profile changes.', 'error');
            return;
          }
        } else {
          const created = await dataService.createProfile({
            ...payloadUpdates,
            password: form.password,
          });

          if (!created) {
            showToast('Creation Failed', 'Failed to register authentication user.', 'error');
            return;
          }

          showToast('Account Created! 👤', `${form.name} registered as ${form.role.toUpperCase()}`, 'success');
        }

        await loadData();
        setIsAddUserOpen(false);
        setForm(emptyForm);
      } catch (err: any) {
        console.error('[AdminUsersPage] Submit exception:', err);
        showToast('Operation Exception', err?.message || 'An error occurred while saving user record.', 'error');
      }
    });
  };

  const handleDelete = async () => {
    if (!confirmDeleteUser) return;
    try {
      const ok = await dataService.deleteProfile(confirmDeleteUser.id);
      if (ok) {
        showToast('Account Deleted', `${confirmDeleteUser.full_name} was removed.`, 'info');
        await loadData();
      } else {
        showToast('Delete Failed', 'Failed to delete user account.', 'error');
      }
    } catch (err) {
      showToast('Delete Failed', 'Could not remove account record.', 'error');
    } finally {
      setConfirmDeleteUser(null);
    }
  };

  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 6) {
      showToast('Invalid Password', 'Password must be at least 6 characters.', 'error');
      return;
    }

    if (!resetPasswordUser) return;
    startSubmittingTransition(async () => {
      const ok = await dataService.updateUserPasswordById(resetPasswordUser.id, newPassword);
      if (ok) {
        showToast('Password Updated 🔒', `Password reset for ${resetPasswordUser.full_name}.`, 'success');
        setResetPasswordUser(null);
        setNewPassword('');
      } else {
        showToast('Reset Failed', 'Failed to update user password.', 'error');
      }
    });
  };

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case 'admin':
        return 'danger';
      case 'manager':
        return 'warning';
      case 'teacher':
        return 'success';
      case 'parent':
        return 'purple';
      default:
        return 'info';
    }
  };

  // Filter users by role + search
  const filteredUsers = usersList.filter((u) => {
    const matchRole = selectedRoleFilter === 'all' || u.role === selectedRoleFilter;
    const q = searchQuery.toLowerCase();
    const matchSearch =
      (u.full_name || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.phone || '').toLowerCase().includes(q) ||
      (u.nic_no || '').toLowerCase().includes(q);
    return matchRole && matchSearch;
  });

  // Reusable Table Columns
  const userColumns: ColumnDef<UserProfile>[] = [
    {
      key: 'full_name',
      header: 'Staff / Account Holder',
      render: (u) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-200 dark:border-indigo-800/80 shrink-0 flex items-center justify-center overflow-hidden shadow-xs">
            {u.avatar_url ? (
              <img src={u.avatar_url} alt={u.full_name} className="w-full h-full object-cover" />
            ) : (
              <User className="w-5 h-5 text-indigo-500" />
            )}
          </div>
          <div>
            <div className="font-extrabold text-slate-900 dark:text-white text-sm flex items-center gap-1">
              {u.title ? `${u.title}. ` : ''}{u.full_name}
            </div>
            <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5 font-mono">
              <Mail className="w-3 h-3 text-slate-400" /> {u.email}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role & Details',
      render: (u) => (
        <div>
          <Badge variant={getRoleBadgeVariant(u.role)}>
            {u.role ? u.role.toUpperCase() : 'USER'}
          </Badge>
          {u.role === 'teacher' && ((u as any).assignedClasses?.length > 0 || (u as any).assignedClass) && (
            <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold mt-1 flex items-center gap-1">
              <School className="w-3 h-3 shrink-0" /> Classes: {Array.isArray((u as any).assignedClasses) && (u as any).assignedClasses.length > 0 ? (u as any).assignedClasses.join(', ') : (u as any).assignedClass}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'nic_no',
      header: 'NIC & Language',
      render: (u) => (
        <div>
          <div className="font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-300">
            {u.nic_no || '—'}
          </div>
          <div className="text-[10px] text-slate-400">
            Pref: {u.language_preference || 'English'}
          </div>
        </div>
      ),
    },
    {
      key: 'phone',
      header: 'Contact Phone',
      render: (u) => (
        <div className="font-mono text-slate-600 dark:text-slate-300 flex items-center gap-1">
          <Phone className="w-3 h-3 text-slate-400" />
          {u.phone || '—'}
        </div>
      ),
    },
    {
      key: 'address',
      header: 'Address',
      render: (u) => (
        <div className="text-slate-500 dark:text-slate-400 max-w-[200px] truncate">
          {u.address || '—'}
        </div>
      ),
    },
  ];

  // Dynamic Form Fields Definition tailored by selected Role
  const userFormFields: FormFieldDef[] = [
    {
      name: 'title',
      label: 'Title',
      type: 'select',
      options: TITLE_OPTIONS,
    },
    {
      name: 'name',
      label: 'Full Name',
      type: 'text',
      required: true,
      placeholder: 'e.g. Sahan Perera',
    },
    {
      name: 'email',
      label: 'Email Address',
      type: 'email',
      required: true,
      placeholder: 'staff@prathibha.lk',
    },
    ...(!editingUser
      ? [
          {
            name: 'password',
            label: 'Initial Account Password',
            type: 'password' as const,
            required: true,
            placeholder: 'Minimum 6 characters',
          },
        ]
      : []),
    {
      name: 'role',
      label: 'System Role',
      type: 'select',
      required: true,
      options: ROLE_OPTIONS,
      placeholder: 'Select Account Role',
      colSpan: 'full',
    },
    // Role-specific field: Teacher assigned classroom
    ...(form.role === 'teacher'
      ? [
          {
            name: 'assignedClass',
            label: 'Assigned Classroom (Teacher)',
            type: 'select' as const,
            searchable: true,
            placeholder: 'Choose assigned classroom',
            options: classrooms.map((cls) => ({
              value: cls.name,
              label: `${cls.name} (${cls.location})`,
            })),
            colSpan: 'full' as const,
          },
        ]
      : []),
    // Role-specific field: Parent linked student
    ...(form.role === 'parent'
      ? [
          {
            name: 'linked_student_ids',
            label: 'Linked Child / Student (Parent)',
            type: 'select' as const,
            searchable: true,
            placeholder: 'Select linked student',
            options: students.map((s) => ({
              value: s.id,
              label: `${s.name} (${s.classroom?.name || 'No Class'})`,
              description: `Parent Phone: ${s.parent_phone || 'N/A'}`,
            })),
            colSpan: 'full' as const,
          },
        ]
      : []),
    {
      name: 'language_preference',
      label: 'Preferred Language',
      type: 'select',
      options: LANGUAGE_OPTIONS,
    },
    {
      name: 'phone',
      label: 'Mobile Phone (+94)',
      type: 'text',
      placeholder: '+94 77 123 4567',
    },
    {
      name: 'nic',
      label: 'NIC Number',
      type: 'text',
      placeholder: '199268301824V',
      colSpan: 'full',
    },
    {
      name: 'address',
      label: 'Residential Address',
      type: 'text',
      placeholder: 'e.g. No. 45, Parliament Road, Rajagiriya, Colombo',
      colSpan: 'full',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Container */}
      <PageHeader
        icon={Shield}
        title="System User Directory"
        subtitle="Manage authenticated user accounts, administrative permissions, and staff details"
        actions={
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition-all shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Register New Account
          </button>
        }
      />

      {/* Role Counts Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {ROLE_OPTIONS.map((r) => {
          const count = usersList.filter((u) => u.role === r.value).length;
          const Icon = r.icon || User;
          return (
            <div
              key={r.value}
              onClick={() => setSelectedRoleFilter(r.value)}
              className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                selectedRoleFilter === r.value
                  ? 'bg-indigo-50/80 dark:bg-indigo-950/60 border-indigo-300 dark:border-indigo-700 ring-2 ring-indigo-500/20'
                  : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <Icon className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <span className="text-xs font-bold font-mono text-indigo-600 bg-indigo-50 dark:bg-indigo-950 px-2 py-0.5 rounded-full">
                  {count}
                </span>
              </div>
              <div className="text-xs font-extrabold text-slate-800 dark:text-white mt-2">
                {r.label}
              </div>
            </div>
          );
        })}
      </div>

      {/* DataTable with Role Filter */}
      <DataTable
        columns={userColumns}
        data={filteredUsers}
        keyExtractor={(u) => u.id}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search by name, email, phone or NIC..."
        filterComponents={
          <div className="w-full sm:w-48 shrink-0">
            <CustomDropdown
              options={ROLE_FILTER_OPTIONS}
              value={selectedRoleFilter}
              onChange={(val) => setSelectedRoleFilter(val)}
            />
          </div>
        }
        emptyMessage="No system user accounts match your search query."
        actions={(userItem) => (
          <>
            <button
              onClick={() => openEdit(userItem)}
              className="p-2 rounded-xl text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 transition-all cursor-pointer"
              title="Edit Profile"
            >
              <Edit className="w-4 h-4" />
            </button>
            <button
              onClick={() => setResetPasswordUser(userItem)}
              className="p-2 rounded-xl text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/60 transition-all cursor-pointer"
              title="Reset Password"
            >
              <Key className="w-4 h-4" />
            </button>
            <button
              onClick={() => setConfirmDeleteUser(userItem)}
              className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition-all cursor-pointer"
              title="Delete Account"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </>
        )}
      />

      {/* Add / Edit User Modal */}
      <Modal
        isOpen={isAddUserOpen}
        onClose={() => setIsAddUserOpen(false)}
        title={editingUser ? `Edit ${editingUser.full_name}'s Account` : 'Register New User Account'}
      >
        <DynamicForm
          fields={userFormFields}
          values={form}
          onChange={(name, val) => setForm((prev) => ({ ...prev, [name]: val }))}
          onSubmit={handleSubmit}
          onCancel={() => setIsAddUserOpen(false)}
          submitText={editingUser ? 'Save Changes' : 'Create User Account'}
          isSubmitting={isSubmitting}
        >
          {/* Avatar Photo Slot */}
          <div className="flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-700/60 mb-2">
            <div className="relative w-16 h-16 rounded-2xl bg-slate-200 dark:bg-slate-700 overflow-hidden shrink-0 border border-slate-300 dark:border-slate-600">
              {photoPreview ? (
                <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
              ) : (
                <User className="w-8 h-8 text-slate-400 absolute inset-0 m-auto" />
              )}
            </div>
            <div>
              <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer shadow-xs">
                <Camera className="w-3.5 h-3.5 text-indigo-600" />
                {photoFile ? 'Change Photo' : 'Upload Avatar'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
              </label>
              <p className="text-[10px] text-slate-400 mt-1">Optional account photo (Max 5MB)</p>
            </div>
          </div>
        </DynamicForm>
      </Modal>

      {/* Reset Password Modal */}
      <Modal
        isOpen={Boolean(resetPasswordUser)}
        onClose={() => setResetPasswordUser(null)}
        title={`Reset Password for ${resetPasswordUser?.full_name}`}
      >
        <form onSubmit={handleResetPassword} className="space-y-4 text-xs">
          <p className="text-slate-500">
            Set a new authentication password for <strong>{resetPasswordUser?.email}</strong>.
          </p>
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              New Password *
            </label>
            <input
              type="password"
              required
              minLength={6}
              placeholder="Minimum 6 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-indigo-500 font-mono text-slate-900 dark:text-white"
            />
          </div>
          <div className="pt-2 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setResetPasswordUser(null)}
              className="px-4 py-2 font-bold text-slate-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold text-xs shadow-md shadow-indigo-600/20 disabled:opacity-60 transition-all cursor-pointer"
            >
              {isSubmitting ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirm Delete Dialog */}
      <ConfirmDialog
        isOpen={Boolean(confirmDeleteUser)}
        onClose={() => setConfirmDeleteUser(null)}
        onConfirm={handleDelete}
        title="Delete User Account?"
        message={`Permanently remove ${confirmDeleteUser?.full_name} (${confirmDeleteUser?.email}) from authentication and system databases?`}
        confirmText="Delete Account"
        variant="danger"
      />
    </div>
  );
}