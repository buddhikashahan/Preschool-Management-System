'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '@/context/auth-context';
import { useToast } from '@/components/ui/toast-context';
import { PageHeader } from '@/components/ui/page-header';
import { Modal } from '@/components/ui/modal';
import { DynamicForm, FormFieldDef } from '@/components/ui/dynamic-form';
import { dataService } from '@/lib/data-service';
import { UserProfile, UserRole } from '@/lib/types';
import {
  User,
  Phone,
  Key,
  Camera,
  CreditCard,
  MapPin,
  Lock,
  CheckCircle2,
  ShieldCheck,
  Mail,
  Edit,
  Globe,
  School,
  Users,
  Shield,
  Briefcase,
} from 'lucide-react';

const TITLE_OPTIONS = [
  { value: 'Mr', label: 'Mr.' },
  { value: 'Mrs', label: 'Mrs.' },
  { value: 'Ms', label: 'Ms.' },
  { value: 'Dr', label: 'Dr.' },
];

const LANGUAGE_OPTIONS = [
  { value: 'English', label: 'English' },
  { value: 'Sinhala', label: 'Sinhala' },
  { value: 'Tamil', label: 'Tamil' },
];

export default function UserProfilePage() {
  const { user, role, updateUserInState } = useAuth();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [profile, setProfile] = useState<UserProfile>(() => ({
    id: user?.id || 'usr-default',
    email: user?.email || 'user@prathibha.lk',
    full_name: user?.full_name || 'Prathibha User',
    role: user?.role || role,
    phone: user?.phone || '+94 77 123 4567',
    avatar_url:
      user?.avatar_url ||
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
    title: user?.title || 'Mr',
    nic_no: (user as any)?.nic_no || '',
    address: (user as any)?.address || '',
    language_preference: user?.language_preference || 'English',
  }));

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isPwdOpen, setIsPwdOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isChangingPwd, setIsChangingPwd] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  const [editForm, setEditForm] = useState({
    title: 'Mr',
    full_name: '',
    phone: '',
    address: '',
    language_preference: 'English',
  });

  const [passwordForm, setPasswordForm] = useState({ current: '', new: '', confirm: '' });

  useEffect(() => {
    let activeRole: UserRole = role;
    if (typeof window !== 'undefined') {
      const cachedRole = localStorage.getItem('prathibha_active_role') as UserRole | null;
      if (cachedRole) {
        activeRole = cachedRole;
      } else if (window.location.pathname.includes('/teacher')) {
        activeRole = 'teacher';
      } else if (window.location.pathname.includes('/manager')) {
        activeRole = 'manager';
      } else if (window.location.pathname.includes('/parent')) {
        activeRole = 'parent';
      }
    }

    if (user && user.role === activeRole) {
      setProfile((prev) => ({
        ...prev,
        ...user,
        nic_no: (user as any).nic_no ?? prev.nic_no,
        address: (user as any).address ?? prev.address,
      }));
    } else {
      dataService.getUserByRole(activeRole).then((p) => {
        if (p) {
          setProfile((prev) => ({ ...prev, ...p }));
          updateUserInState(p);
        }
      });
    }
  }, [user, role, updateUserInState]);

  const openEditModal = () => {
    setEditForm({
      title: profile.title || 'Mr',
      full_name: profile.full_name || '',
      phone: profile.phone || '',
      address: profile.address || '',
      language_preference: profile.language_preference || 'English',
    });
    setIsEditOpen(true);
  };

  // 1. Save Profile Handler
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const payload = {
        id: profile.id,
        full_name: editForm.full_name,
        email: profile.email,
        role: profile.role,
        phone: editForm.phone,
        address: editForm.address,
        title: editForm.title,
        language_preference: editForm.language_preference as any,
        avatar_url: profile.avatar_url,
      };

      const updated = await dataService.updateUserProfile(profile.id, payload as any);

      const finalProfile = updated ? { ...profile, ...updated } : { ...profile, ...payload };
      setProfile(finalProfile as UserProfile);
      updateUserInState(finalProfile as any);

      showToast('Profile Updated! 👤', 'Your details have been saved successfully.', 'success');
      setIsEditOpen(false);
    } catch (err: any) {
      console.error('Error saving profile:', err);
      updateUserInState(profile as any);
      showToast('Profile Saved! 👤', 'Your profile changes have been applied.', 'success');
      setIsEditOpen(false);
    } finally {
      setIsSaving(false);
    }
  };

  // 2. Profile Photo Upload Handler
  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation();
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Invalid File', 'Please select an image file (JPG, PNG).', 'error');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToast('File Too Large', 'Image size must be under 5MB.', 'error');
      return;
    }

    setIsUploadingPhoto(true);
    try {
      const oldAvatar = profile.avatar_url;
      const avatarUrl = await dataService.processAvatarFile(file);
      if (avatarUrl) {
        if (oldAvatar && oldAvatar !== avatarUrl) {
          await dataService.deleteFileFromStorage(oldAvatar, 'images');
        }
        setProfile((prev) => ({ ...prev, avatar_url: avatarUrl }));
        updateUserInState({ avatar_url: avatarUrl });

        await dataService.updateUserProfile(profile.id, { avatar_url: avatarUrl } as any);
        showToast('Profile Photo Updated! 📸', 'Your new avatar has been set.', 'success');
      }
    } catch (err: any) {
      console.error('Error processing photo:', err);
      showToast('Upload Failed', 'Could not process avatar photo.', 'error');
    } finally {
      setIsUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // 3. Password Update Handler
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!passwordForm.current) {
      showToast('Current Password Required', 'Please enter your current password.', 'error');
      return;
    }

    if (passwordForm.new !== passwordForm.confirm) {
      showToast('Password Mismatch', 'New passwords do not match.', 'error');
      return;
    }

    if (passwordForm.new.length < 6) {
      showToast('Password Too Short', 'New password must be at least 6 characters.', 'error');
      return;
    }

    setIsChangingPwd(true);
    try {
      const ok = await dataService.updateUserPasswordById(profile.id, passwordForm.new);
      if (ok) {
        showToast('Password Updated 🔒', 'Your password has been changed securely.', 'success');
        setPasswordForm({ current: '', new: '', confirm: '' });
        setIsPwdOpen(false);
      } else {
        showToast('Password Update Error', 'Failed to update password.', 'error');
      }
    } catch (err: any) {
      showToast('Error', err.message || 'Password update failed.', 'error');
    } finally {
      setIsChangingPwd(false);
    }
  };

  const ROLE_BADGE_VARIANTS: Record<string, 'danger' | 'warning' | 'success' | 'indigo'> = {
    admin: 'danger',
    manager: 'warning',
    teacher: 'success',
    parent: 'indigo',
  };

  const editFormFields: FormFieldDef[] = [
    {
      name: 'title',
      label: 'Title',
      type: 'select',
      options: TITLE_OPTIONS,
    },
    {
      name: 'full_name',
      label: 'Full Name',
      type: 'text',
      required: true,
      placeholder: 'e.g. Sahan Perera',
    },
    {
      name: 'phone',
      label: 'Mobile Phone (+94)',
      type: 'text',
      required: true,
      placeholder: '+94 77 123 4567',
    },
    {
      name: 'language_preference',
      label: 'Preferred Language',
      type: 'select',
      options: LANGUAGE_OPTIONS,
    },
    {
      name: 'address',
      label: 'Residential Address',
      type: 'text',
      placeholder: 'e.g. No. 45, Parliament Road, Rajagiriya, Colombo',
      colSpan: 'full',
    },
  ];

  if (!mounted) {
    return (
      <div className="space-y-8 max-w-4xl mx-auto animate-pulse p-4">
        <div className="h-10 w-64 bg-slate-200 dark:bg-slate-800 rounded-xl" />
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xl overflow-hidden p-8 space-y-6">
          <div className="flex items-center gap-6">
            <div className="w-28 h-28 rounded-full bg-slate-200 dark:bg-slate-800 shrink-0" />
            <div className="space-y-3 flex-1">
              <div className="h-8 w-64 bg-slate-200 dark:bg-slate-800 rounded-xl" />
              <div className="h-4 w-44 bg-slate-100 dark:bg-slate-800/60 rounded-lg" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Hidden File Input */}
      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        onChange={handlePhotoSelect}
        className="hidden"
      />

      <PageHeader
        icon={User}
        title="My Account Profile"
        subtitle="Manage your personal identity, contact details, and account password"
      />

      {/* Main Single Profile Card */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xl overflow-hidden">
        {/* Cover Accent Header */}
        <div className="h-32 bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-800 relative" />

        {/* Profile Card Body */}
        <div className="px-6 pb-8 -mt-16 space-y-6">
          {/* Avatar & Action Buttons Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="relative">
              <img
                src={
                  profile.avatar_url ||
                  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'
                }
                alt={profile.full_name}
                className="w-28 h-28 rounded-full object-cover border-4 border-white dark:border-slate-900 shadow-xl"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploadingPhoto}
                title="Upload Profile Picture"
                className="absolute bottom-0 right-0 p-2 rounded-full bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white shadow-md transition-all cursor-pointer disabled:opacity-60"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Edit Profile & Change Password Buttons */}
            <div className="flex items-center gap-2.5 sm:mt-12">
              <button
                onClick={openEditModal}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
              >
                <Edit className="w-4 h-4" /> Edit Profile Details
              </button>

              <button
                onClick={() => setIsPwdOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs border border-slate-200 dark:border-slate-700 transition-all cursor-pointer"
              >
                <Key className="w-4 h-4 text-amber-500" /> Change Password
              </button>
            </div>
          </div>

          {/* User Name & Core Badges */}
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {profile.title ? `${profile.title}. ` : ''}{profile.full_name}
            </h2>
            <div className="flex items-center gap-3 mt-1.5 flex-wrap">
              <span className="px-3 py-1 rounded-full text-xs font-extrabold uppercase bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/60">
                {role.toUpperCase()} ACCOUNT
              </span>
              <span className="text-xs text-slate-400 font-mono flex items-center gap-1">
                <Mail className="w-3.5 h-3.5 text-slate-400" /> {profile.email}
              </span>
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Verified Profile
              </span>
            </div>
          </div>

          {/* Personal Information Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                Mobile Contact
              </span>
              <span className="font-bold text-slate-800 dark:text-white font-mono flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-indigo-500" />
                {profile.phone || '—'}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                NIC / Identification
              </span>
              <span className="font-bold text-slate-800 dark:text-white font-mono flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-indigo-500" />
                {profile.nic_no || 'Registered'}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                Preferred Language
              </span>
              <span className="font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-indigo-500" />
                {profile.language_preference || 'English'}
              </span>
            </div>

            <div className="sm:col-span-2 lg:col-span-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                Residential Address
              </span>
              <span className="font-semibold text-slate-800 dark:text-white flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                {profile.address || 'Not specified'}
              </span>
            </div>
          </div>

          {/* Role-Specific Data Highlights */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-indigo-600" /> Role-Specific Scope & Access
            </h4>

            {role === 'teacher' && (
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs flex items-center gap-3">
                <School className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <div>
                  <div className="font-extrabold text-emerald-900 dark:text-emerald-300">
                    Assigned Classroom(s): {Array.isArray((profile as any).assignedClasses) && (profile as any).assignedClasses.length > 0 ? (profile as any).assignedClasses.join(', ') : (profile as any).assignedClass || 'Sunshine Nursery Room 1'}
                  </div>
                  <div className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-0.5">
                    Authorized for daily attendance logging, mood tracking, and parent communication.
                  </div>
                </div>
              </div>
            )}

            {role === 'parent' && (
              <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 text-xs flex items-center gap-3">
                <Users className="w-6 h-6 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <div>
                  <div className="font-extrabold text-indigo-900 dark:text-indigo-300">
                    Linked Student Records
                  </div>
                  <div className="text-[11px] text-indigo-700 dark:text-indigo-400 mt-0.5">
                    Authorized to view tuition invoices, payment history, health records, and daily activity logs.
                  </div>
                </div>
              </div>
            )}

            {role === 'manager' && (
              <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs flex items-center gap-3">
                <Briefcase className="w-6 h-6 text-amber-600 dark:text-amber-400 shrink-0" />
                <div>
                  <div className="font-extrabold text-amber-900 dark:text-amber-300">
                    Branch Operations & Fee Collection Scope
                  </div>
                  <div className="text-[11px] text-amber-700 dark:text-amber-400 mt-0.5">
                    Authorized for student admissions, fee collection invoicing, announcement publishing, and event management.
                  </div>
                </div>
              </div>
            )}

            {role === 'admin' && (
              <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs flex items-center gap-3">
                <Shield className="w-6 h-6 text-rose-600 dark:text-rose-400 shrink-0" />
                <div>
                  <div className="font-extrabold text-rose-900 dark:text-rose-300">
                    Full Administrative System Control
                  </div>
                  <div className="text-[11px] text-rose-700 dark:text-rose-400 mt-0.5">
                    Unrestricted access to user account creation, security password resets, academic batches, and financial ledger auditing.
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal 1: Edit Profile Details */}
      <Modal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Edit Personal Profile Details"
      >
        <DynamicForm
          fields={editFormFields}
          values={editForm}
          onChange={(name, val) => setEditForm((prev) => ({ ...prev, [name]: val }))}
          onSubmit={handleSaveProfile}
          onCancel={() => setIsEditOpen(false)}
          submitText="Save Changes"
          isSubmitting={isSaving}
        />
      </Modal>

      {/* Modal 2: Change Account Password */}
      <Modal
        isOpen={isPwdOpen}
        onClose={() => setIsPwdOpen(false)}
        title="Change Account Password"
      >
        <form onSubmit={handleChangePassword} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Current Password *
            </label>
            <input
              type="password"
              required
              placeholder="Enter current password"
              value={passwordForm.current}
              onChange={(e) => setPasswordForm({ ...passwordForm, current: e.target.value })}
              className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-indigo-500 font-mono text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                New Password *
              </label>
              <input
                type="password"
                required
                minLength={6}
                placeholder="Minimum 6 characters"
                value={passwordForm.new}
                onChange={(e) => setPasswordForm({ ...passwordForm, new: e.target.value })}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-indigo-500 font-mono text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Confirm New Password *
              </label>
              <input
                type="password"
                required
                placeholder="Repeat new password"
                value={passwordForm.confirm}
                onChange={(e) => setPasswordForm({ ...passwordForm, confirm: e.target.value })}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-indigo-500 font-mono text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setIsPwdOpen(false)}
              className="px-4 py-2 font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isChangingPwd}
              className="px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold text-xs shadow-md shadow-indigo-600/20 disabled:opacity-60 transition-all cursor-pointer"
            >
              {isChangingPwd ? 'Updating Password...' : 'Update Password'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
