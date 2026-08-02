'use client';

import React from 'react';
import { Baby, Sun, Compass, BookOpenCheck, Clock, Check } from 'lucide-react';

const PROGRAMS = [
  {
    id: 'toddlers',
    title: 'Rainbow Toddlers',
    age: '1.5 - 2.0 Years',
    icon: Baby,
    color: 'from-amber-400 to-orange-500',
    bgLight: 'bg-amber-50 dark:bg-amber-950/30',
    borderColor: 'border-amber-200 dark:border-amber-800',
    description: 'A gentle introduction to structured play, sensory exploration, and early motor skill development in a nurturing nest.',
    features: ['Sensory Play Labs', 'Guided Toddler Yoga', 'Language Initiation', 'Potty Training Support'],
  },
  {
    id: 'nursery',
    title: 'Sunshine Nursery',
    age: '2.0 - 3.0 Years',
    icon: Sun,
    color: 'from-sky-400 to-indigo-500',
    bgLight: 'bg-sky-50 dark:bg-sky-950/30',
    borderColor: 'border-sky-200 dark:border-sky-800',
    description: 'Encouraging curiosity, social interactions, creative arts, and basic vocal expression through fun interactive storytelling.',
    features: ['Interactive Circle Time', 'Phonics Pre-reading', 'Color & Shape Recognition', 'Outdoor Sand & Water Play'],
  },
  {
    id: 'kindergarten',
    title: 'Little Explorers Kindergarten',
    age: '3.0 - 4.0 Years',
    icon: Compass,
    color: 'from-emerald-400 to-teal-500',
    bgLight: 'bg-emerald-50 dark:bg-emerald-950/30',
    borderColor: 'border-emerald-200 dark:border-emerald-800',
    description: 'Developing problem-solving, math concepts, early handwriting, and STEM activities that foster independent thinking.',
    features: ['STEM Lego Discovery', 'Trilingual Phonics (EN/SI/TA)', 'Numeracy & Patterns', 'Music & Drama Troupe'],
  },
  {
    id: 'prek',
    title: 'Junior Scholars Pre-K',
    age: '4.0 - 5.0 Years',
    icon: BookOpenCheck,
    color: 'from-purple-400 to-pink-500',
    bgLight: 'bg-purple-50 dark:bg-purple-950/30',
    borderColor: 'border-purple-200 dark:border-purple-800',
    description: 'Comprehensive primary school preparation empowering confidence, logical reasoning, and structured project work.',
    features: ['Primary Readiness Math', 'Reading Fluency', 'Junior Robotics Lab', 'Leadership & Team Sports'],
  },
];

export function Programs() {
  return (
    <section id="programs" className="py-20 bg-slate-50 dark:bg-slate-900/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-bold uppercase tracking-wider mb-3">
            Tailored Curriculums
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Learning Programs Designed for Every Age & Stage
          </h2>
          <p className="mt-4 text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed">
            Our holistic early learning framework blends international play-based standards with character building to prepare children for lifelong success.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {PROGRAMS.map((prog) => {
            const Icon = prog.icon;
            return (
              <div
                key={prog.id}
                className={`rounded-3xl p-6 bg-white dark:bg-slate-900 border ${prog.borderColor} shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all flex flex-col justify-between`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className={`p-3.5 rounded-2xl bg-gradient-to-tr ${prog.color} text-white shadow-md`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      <Clock className="w-3 h-3 text-indigo-500" /> {prog.age}
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-slate-900 dark:text-white">{prog.title}</h3>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed font-normal">
                    {prog.description}
                  </p>

                  <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    {prog.features.map((feat, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                        <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-8 pt-4">
                  <a
                    href="#calculator"
                    className="block w-full py-2.5 rounded-xl text-center text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 transition-colors"
                  >
                    View Fee & Schedule
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
