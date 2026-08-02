'use client';

import React, { useState } from 'react';
import { Calculator, Check, ShieldCheck, Sparkles } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

export function TuitionCalculator() {
  const [program, setProgram] = useState<'toddler' | 'nursery' | 'kindergarten' | 'prek'>('nursery');
  const [schedule, setSchedule] = useState<'half' | 'full'>('full');
  const [includeMeals, setIncludeMeals] = useState(true);
  const [includeTransport, setIncludeTransport] = useState(false);

  const baseRates = {
    toddler: { half: 32000, full: 45000 },
    nursery: { half: 35000, full: 48000 },
    kindergarten: { half: 38000, full: 52000 },
    prek: { half: 40000, full: 55000 },
  };

  const baseFee = baseRates[program][schedule];
  const mealFee = includeMeals ? 8500 : 0;
  const transportFee = includeTransport ? 12000 : 0;
  const totalPerTerm = baseFee + mealFee + transportFee;

  return (
    <div className="bg-gradient-to-br from-indigo-900 via-slate-900 to-indigo-950 text-white rounded-3xl p-8 sm:p-12 shadow-2xl relative overflow-hidden my-16">
      {/* Decorative Blobs */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-semibold uppercase tracking-wider mb-4 border border-amber-500/30">
            <Calculator className="w-3.5 h-3.5" /> Transparent Fee Estimator
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Calculate Tuition & Enrolment Fees
          </h2>
          <p className="mt-3 text-slate-300 text-sm leading-relaxed">
            Customize your child's learning experience with flexible half-day or full-day schedules and organic meal options.
          </p>

          <div className="mt-8 space-y-6">
            {/* Program Selection */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                1. Select Program
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: 'toddler', label: 'Toddlers', age: '1.5-2 Yrs' },
                  { id: 'nursery', label: 'Nursery', age: '2-3 Yrs' },
                  { id: 'kindergarten', label: 'Kindergarten', age: '3-4 Yrs' },
                  { id: 'prek', label: 'Pre-K', age: '4-5 Yrs' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setProgram(item.id as any)}
                    className={`p-3 rounded-2xl border text-center transition-all ${
                      program === item.id
                        ? 'bg-indigo-600 border-indigo-400 text-white shadow-lg font-bold'
                        : 'bg-slate-800/60 border-slate-700 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <div className="text-sm font-semibold">{item.label}</div>
                    <div className="text-xs text-slate-300 opacity-80 mt-0.5">{item.age}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Schedule Selection */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                2. Choose Schedule
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setSchedule('half')}
                  className={`p-3.5 rounded-2xl border flex items-center justify-between transition-all ${
                    schedule === 'half'
                      ? 'bg-indigo-600 border-indigo-400 text-white font-bold'
                      : 'bg-slate-800/60 border-slate-700 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <div className="text-left">
                    <div className="text-sm">Half Day</div>
                    <div className="text-xs text-slate-300 font-normal">08:00 AM - 12:30 PM</div>
                  </div>
                  {schedule === 'half' && <Check className="w-5 h-5" />}
                </button>

                <button
                  type="button"
                  onClick={() => setSchedule('full')}
                  className={`p-3.5 rounded-2xl border flex items-center justify-between transition-all ${
                    schedule === 'full'
                      ? 'bg-indigo-600 border-indigo-400 text-white font-bold'
                      : 'bg-slate-800/60 border-slate-700 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <div className="text-left">
                    <div className="text-sm">Full Day + Daycare</div>
                    <div className="text-xs text-slate-300 font-normal">08:00 AM - 05:30 PM</div>
                  </div>
                  {schedule === 'full' && <Check className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {/* Add-ons */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                3. Optional Add-ons
              </label>
              <div className="space-y-2">
                <label className="flex items-center justify-between p-3.5 bg-slate-800/60 border border-slate-700 rounded-2xl cursor-pointer hover:bg-slate-800">
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={includeMeals}
                      onChange={(e) => setIncludeMeals(e.target.checked)}
                      className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 bg-slate-700 border-slate-600"
                    />
                    <div>
                      <div className="text-sm font-semibold">Organic Meal & Snack Plan</div>
                      <div className="text-xs text-slate-400">Fresh morning snack, warm lunch, and afternoon tea</div>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-amber-400">+LKR 8,500/term</span>
                </label>

                <label className="flex items-center justify-between p-3.5 bg-slate-800/60 border border-slate-700 rounded-2xl cursor-pointer hover:bg-slate-800">
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={includeTransport}
                      onChange={(e) => setIncludeTransport(e.target.checked)}
                      className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 bg-slate-700 border-slate-600"
                    />
                    <div>
                      <div className="text-sm font-semibold">Safe AC School Van Service</div>
                      <div className="text-xs text-slate-400">GPS tracked door-to-door pick up and drop off</div>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-amber-400">+LKR 12,000/term</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Output Card */}
        <div className="lg:col-span-5">
          <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-6 sm:p-8 text-center space-y-6">
            <div className="inline-flex p-3 rounded-2xl bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider">
              Termly Fee Summary
            </div>

            <div>
              <div className="text-xs text-slate-300 font-medium">Estimated Tuition & Services</div>
              <div className="text-4xl sm:text-5xl font-black text-amber-300 mt-1 tracking-tight">
                {formatCurrency(totalPerTerm)}
              </div>
              <div className="text-xs text-slate-400 mt-1">Per Term (3 Months) • Includes Learning Materials</div>
            </div>

            <div className="space-y-2 text-xs text-slate-300 text-left border-t border-white/10 pt-4">
              <div className="flex justify-between">
                <span>Tuition ({program.toUpperCase()} - {schedule}):</span>
                <span className="font-semibold">{formatCurrency(baseFee)}</span>
              </div>
              <div className="flex justify-between">
                <span>Organic Meals:</span>
                <span className="font-semibold">{includeMeals ? formatCurrency(8500) : 'Excluded'}</span>
              </div>
              <div className="flex justify-between">
                <span>AC Transport:</span>
                <span className="font-semibold">{includeTransport ? formatCurrency(12000) : 'Excluded'}</span>
              </div>
            </div>

            <div className="pt-2">
              <div className="flex items-center justify-center gap-2 text-xs text-emerald-400 font-medium mb-3">
                <ShieldCheck className="w-4 h-4" /> 10% Sibling Discount available for 2nd child
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
