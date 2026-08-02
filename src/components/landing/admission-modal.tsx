'use client';

import React, { useState } from 'react';
import { Modal } from '@/components/ui/modal';
import { CustomDropdown } from '@/components/ui/dropdown';
import { useToast } from '@/components/ui/toast-context';
import { dataService } from '@/lib/data-service';
import confetti from 'canvas-confetti';
import { Sparkles, Calendar, User, Mail, Phone, BookOpen, Send } from 'lucide-react';

interface AdmissionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const PROGRAM_OPTIONS = [
  { value: 'Rainbow Toddlers (1.5 - 2 Yrs)', label: 'Rainbow Toddlers (1.5 - 2 Years)', description: 'Sensory exploration & motor skills' },
  { value: 'Sunshine Nursery (2 - 3 Yrs)', label: 'Sunshine Nursery (2 - 3 Years)', description: 'Language, social play & creative arts' },
  { value: 'Little Explorers Kindergarten (3 - 4 Yrs)', label: 'Little Explorers Kindergarten (3 - 4 Years)', description: 'Phonics, math concepts & STEM' },
  { value: 'Junior Scholars Pre-K (4 - 5 Yrs)', label: 'Junior Scholars Pre-K (4 - 5 Years)', description: 'Primary school readiness program' },
];

export function AdmissionModal({ isOpen, onClose }: AdmissionModalProps) {
  const { showToast } = useToast();
  const [formData, setFormData] = useState({
    parentName: '',
    parentEmail: '',
    parentPhone: '',
    childName: '',
    childDob: '',
    program: PROGRAM_OPTIONS[1].value,
    notes: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.parentName || !formData.childName || !formData.parentPhone) {
      showToast('Missing Fields', 'Please fill in all required fields.', 'error');
      return;
    }

    setIsSubmitting(true);

    await dataService.addAdmission({
      child_name: formData.childName,
      child_birthday: formData.childDob || '2023-01-01',
      parent_name: formData.parentName,
      parent_email: formData.parentEmail,
      parent_phone: formData.parentPhone,
      program_interested: formData.program,
    });

    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
    });

      showToast('Application Submitted! 🎉', 'Our admissions officer will contact you within 24 hours.', 'success');
      setIsSubmitting(false);
      onClose();
      setFormData({
        parentName: '',
        parentEmail: '',
        parentPhone: '',
        childName: '',
        childDob: '',
        program: PROGRAM_OPTIONS[1].value,
        notes: '',
      });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="xl">
      <div>
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 bg-amber-100 dark:bg-amber-950/40 text-amber-600 rounded-2xl">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-800 dark:text-white">Apply for Admission</h3>
            <p className="text-xs text-slate-500">Enroll your child at Prathibha Pre-School for the 2026 Academic Year</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Parent / Guardian Name *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  required
                  placeholder="e.g. Kavinda Fernando"
                  value={formData.parentName}
                  onChange={(e) => setFormData({ ...formData, parentName: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Phone Number *
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="tel"
                  required
                  placeholder="+94 77 123 4567"
                  value={formData.parentPhone}
                  onChange={(e) => setFormData({ ...formData, parentPhone: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  placeholder="parent@example.com"
                  value={formData.parentEmail}
                  onChange={(e) => setFormData({ ...formData, parentEmail: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Child's Full Name *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-indigo-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  required
                  placeholder="e.g. Senuri Fernando"
                  value={formData.childName}
                  onChange={(e) => setFormData({ ...formData, childName: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Child's Date of Birth
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="date"
                  value={formData.childDob}
                  onChange={(e) => setFormData({ ...formData, childDob: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <CustomDropdown
              label="Select Program"
              options={PROGRAM_OPTIONS}
              value={formData.program}
              onChange={(val) => setFormData({ ...formData, program: val })}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Special Requests or Notes
            </label>
            <textarea
              rows={3}
              placeholder="Allergies, preferred start date, or morning/full-day preference..."
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl font-medium text-sm text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm text-white bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-200 dark:shadow-none transition-all"
            >
              <Send className="w-4 h-4" />
              {isSubmitting ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
