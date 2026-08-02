'use client';

import React from 'react';
import { Camera, Utensils, ShieldCheck, Smartphone, Cpu, Trees, Stethoscope, Bus } from 'lucide-react';

const FACILITIES = [
  {
    icon: Smartphone,
    title: 'Real-Time Parent App Updates',
    description: 'Instant notifications on your phone for daily attendance, meals eaten, nap times, photos, and direct teacher chat.',
    color: 'bg-indigo-500',
  },
  {
    icon: Camera,
    title: 'CCTV Monitored Classrooms',
    description: 'Full campus HD video surveillance with secure access protocols prioritizing child safety at all times.',
    color: 'bg-rose-500',
  },
  {
    icon: Utensils,
    title: 'Nutritious Organic Meals',
    description: 'Chef-prepared fresh balanced meals and fruit snacks certified by pediatric dietitians with allergy customization.',
    color: 'bg-amber-500',
  },
  {
    icon: Cpu,
    title: 'STEM & Robotics Play Lab',
    description: 'Hands-on interactive learning with block coding, smart touch tablets, and tactile puzzle building.',
    color: 'bg-emerald-500',
  },
  {
    icon: Trees,
    title: 'Eco-Friendly Play Turf',
    description: 'Soft cushioned outdoor play gardens with splash zones, sandbox, and shaded climbing structures.',
    color: 'bg-teal-500',
  },
  {
    icon: Stethoscope,
    title: 'On-Site Medical & First Aid',
    description: 'Dedicated school nursing station with regular health check-ups and immediate emergency response care.',
    color: 'bg-purple-500',
  },
];

export function Facilities() {
  return (
    <section id="facilities" className="py-20 bg-white dark:bg-slate-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold uppercase tracking-wider mb-3">
            Smart & Safe Environment
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Designed for Safety, Wonder, & Modern Convenience
          </h2>
          <p className="mt-4 text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed">
            Every corner of Prathibha Pre-School is crafted to ignite curiosity while providing parents total peace of mind.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {FACILITIES.map((fac, idx) => {
            const Icon = fac.icon;
            return (
              <div
                key={idx}
                className="p-8 rounded-3xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 hover:border-indigo-200 dark:hover:border-indigo-800 hover:shadow-xl transition-all group"
              >
                <div className={`w-14 h-14 rounded-2xl ${fac.color} text-white flex items-center justify-center shadow-lg mb-6 group-hover:scale-110 transition-transform`}>
                  <Icon className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">{fac.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                  {fac.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
