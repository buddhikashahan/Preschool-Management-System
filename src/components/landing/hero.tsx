'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Sparkles, Shield, HeartHandshake, Play, ArrowRight, Star, CheckCircle, Users } from 'lucide-react';
import { AdmissionModal } from './admission-modal';

export function Hero() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <section className="relative pt-12 pb-20 lg:pt-20 lg:pb-32 overflow-hidden hero-gradient">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Left Column: Heading & CTAs */}
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-4 h-4 text-amber-500" />
              Sri Lanka's Premier Smart Preschool & Daycare
            </div>

            <h1 className="text-4xl sm:text-6xl font-black text-slate-900 dark:text-white tracking-tight leading-[1.1]">
              Nurturing Curious Minds for a{' '}
              <span className="gradient-text-primary">Brighter Tomorrow</span>
            </h1>

            <p className="text-slate-600 dark:text-slate-300 text-base sm:text-lg leading-relaxed max-w-2xl mx-auto lg:mx-0 font-medium">
              Prathibha Pre-School combines play-based learning, STEM early foundations, and real-time parent updates in a safe, loving environment designed for early childhood development.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
              <button
                onClick={() => setIsModalOpen(true)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-8 py-4 rounded-2xl text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xl shadow-indigo-500/25 hover:scale-[1.02] transition-all"
              >
                Enroll Your Child <ArrowRight className="w-5 h-5" />
              </button>

              <Link
                href="/login"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-2xl text-sm font-bold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm hover:bg-slate-50 transition-all"
              >
                <Users className="w-5 h-5 text-indigo-600" />
                Explore Role Dashboards
              </Link>
            </div>

            {/* Key Trust Signals */}
            <div className="pt-6 grid grid-cols-3 gap-4 border-t border-slate-200/60 dark:border-slate-800/60 max-w-lg mx-auto lg:mx-0">
              <div>
                <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">12+</div>
                <div className="text-xs text-slate-500 font-medium mt-0.5">Years Excellence</div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">1,200+</div>
                <div className="text-xs text-slate-500 font-medium mt-0.5">Happy Graduates</div>
              </div>
              <div>
                <div className="flex items-center text-amber-500 font-extrabold text-2xl sm:text-3xl">
                  4.9 <Star className="w-5 h-5 fill-amber-400 text-amber-400 ml-1" />
                </div>
                <div className="text-xs text-slate-500 font-medium mt-0.5">Parent Rating</div>
              </div>
            </div>
          </div>

          {/* Right Column: Visual Card Stack */}
          <div className="lg:col-span-5 relative">
            <div className="relative mx-auto max-w-md lg:max-w-none">
              
              {/* Main Card Image */}
              <div className="relative rounded-3xl overflow-hidden border-4 border-white dark:border-slate-800 shadow-2xl bg-white dark:bg-slate-800 transform rotate-1 hover:rotate-0 transition-transform duration-300">
                <img
                  src="https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=800&auto=format&fit=crop&q=80"
                  alt="Children learning happily at Prathibha Preschool"
                  className="w-full h-80 sm:h-96 object-cover"
                />
                
                {/* Overlay Badge */}
                <div className="absolute bottom-4 left-4 right-4 p-4 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md rounded-2xl shadow-lg border border-white/50 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-indigo-600 uppercase tracking-wider">Live Parent Updates</div>
                    <div className="text-sm font-extrabold text-slate-800 dark:text-white">Real-Time Daily Activities</div>
                  </div>
                  <span className="w-3 h-3 rounded-full bg-emerald-500 animate-ping" />
                </div>
              </div>

              {/* Floating Stat Card 1 */}
              <div className="absolute -top-6 -left-6 bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-700 hidden sm:flex items-center gap-3 animate-float">
                <div className="p-3 bg-emerald-100 text-emerald-600 rounded-xl">
                  <Shield className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs text-slate-400 font-semibold uppercase">Safety First</div>
                  <div className="text-sm font-bold text-slate-800 dark:text-white">24/7 CCTV & Nurse On-site</div>
                </div>
              </div>

              {/* Floating Stat Card 2 */}
              <div className="absolute -bottom-6 -right-6 bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-700 hidden sm:flex items-center gap-3 animate-float-delayed">
                <div className="p-3 bg-amber-100 text-amber-600 rounded-xl">
                  <HeartHandshake className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs text-slate-400 font-semibold uppercase">Qualified Staff</div>
                  <div className="text-sm font-bold text-slate-800 dark:text-white">1:5 Teacher Ratio</div>
                </div>
              </div>

            </div>
          </div>

        </div>
      </div>

      <AdmissionModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </section>
  );
}
