'use client';

import React from 'react';
import { CustomDropdown, DropdownOption } from './dropdown';
import { CustomDatePicker } from './date-picker';
import { Loader2 } from 'lucide-react';

export type FieldType =
  | 'text'
  | 'email'
  | 'password'
  | 'number'
  | 'select'
  | 'date'
  | 'textarea';

export interface FormFieldDef {
  name: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  required?: boolean;
  options?: DropdownOption[];
  colSpan?: 1 | 2 | 3 | 4 | 'full';
  rows?: number;
  disabled?: boolean;
  searchable?: boolean;
}

export interface DynamicFormProps {
  fields: FormFieldDef[];
  values: Record<string, any>;
  onChange: (fieldName: string, value: any) => void;
  onSubmit: (e: React.FormEvent) => void;
  submitText?: string;
  cancelText?: string;
  onCancel?: () => void;
  isSubmitting?: boolean;
  children?: React.ReactNode;
  gridCols?: 1 | 2 | 3 | 4;
}

export function DynamicForm({
  fields,
  values,
  onChange,
  onSubmit,
  submitText = 'Save',
  cancelText = 'Cancel',
  onCancel,
  isSubmitting = false,
  children,
  gridCols = 2,
}: DynamicFormProps) {
  const getColSpanClass = (span?: 1 | 2 | 3 | 4 | 'full') => {
    if (span === 'full') return 'col-span-full';
    if (span === 1) return 'sm:col-span-1';
    if (span === 2) return 'sm:col-span-2';
    if (span === 3) return 'sm:col-span-3';
    if (span === 4) return 'sm:col-span-4';
    return '';
  };

  const getGridClass = () => {
    if (gridCols === 1) return 'grid-cols-1';
    if (gridCols === 3) return 'grid-cols-1 sm:grid-cols-3';
    if (gridCols === 4) return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';
    return 'grid-cols-1 sm:grid-cols-2';
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {/* Optional Custom Slots (e.g. Photo Upload) */}
      {children}

      {/* Grid Fields */}
      <div className={`grid ${getGridClass()} gap-4 items-start pb-2`}>
        {fields.map((field) => {
          const value = values[field.name] ?? '';
          const colClass = getColSpanClass(field.colSpan);
          const cleanLabel = field.label.replace(/\s*\*\s*$/, '');
          const labelWithStar = field.required ? `${cleanLabel} *` : cleanLabel;

          if (field.type === 'select') {
            return (
              <div key={field.name} className={colClass}>
                <CustomDropdown
                  label={cleanLabel}
                  options={field.options || []}
                  value={value}
                  placeholder={field.placeholder || `Select ${cleanLabel}`}
                  onChange={(val) => onChange(field.name, val)}
                  disabled={field.disabled}
                  searchable={field.searchable}
                />
              </div>
            );
          }

          if (field.type === 'date') {
            return (
              <div key={field.name} className={colClass}>
                <CustomDatePicker
                  label={cleanLabel}
                  value={value}
                  placeholder={field.placeholder || `Select ${cleanLabel}`}
                  onChange={(val) => onChange(field.name, val)}
                />
              </div>
            );
          }

          if (field.type === 'textarea') {
            return (
              <div key={field.name} className={colClass}>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  {labelWithStar}
                </label>
                <textarea
                  rows={field.rows || 3}
                  required={field.required}
                  placeholder={field.placeholder}
                  value={value}
                  disabled={field.disabled}
                  onChange={(e) => onChange(field.name, e.target.value)}
                  className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs sm:text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all resize-none disabled:opacity-60"
                />
              </div>
            );
          }

          return (
            <div key={field.name} className={colClass}>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                {labelWithStar}
              </label>
              <input
                type={field.type}
                required={field.required}
                placeholder={field.placeholder}
                value={value}
                disabled={field.disabled}
                onChange={(e) => onChange(field.name, e.target.value)}
                className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs sm:text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all disabled:opacity-60"
              />
            </div>
          );
        })}
      </div>

      {/* Buttons Bar */}
      <div className="pt-3 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 font-bold text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors"
          >
            {cancelText}
          </button>
        )}
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold text-xs shadow-md shadow-indigo-600/20 disabled:opacity-60 flex items-center gap-2 transition-all cursor-pointer"
        >
          {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          <span>{isSubmitting ? 'Saving...' : submitText}</span>
        </button>
      </div>
    </form>
  );
}
