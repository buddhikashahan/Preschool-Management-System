'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { GraduationCap, Sparkles, LogIn, Menu, X, ArrowRight } from 'lucide-react';
import { AdmissionModal } from './admission-modal';

export function Navbar() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 transition-all shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition-transform">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white block leading-none">
                Prathibha
              </span>
              <span className="text-xs font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400 block mt-0.5">
                Pre-School & Daycare
              </span>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-600 dark:text-slate-300">
            <a href="#programs" className="hover:text-indigo-600 transition-colors">
              Programs
            </a>
            <a href="#facilities" className="hover:text-indigo-600 transition-colors">
              Smart Campus
            </a>
            <a href="#calculator" className="hover:text-indigo-600 transition-colors">
              Tuition Fees
            </a>
            <a href="#testimonials" className="hover:text-indigo-600 transition-colors">
              Parents Say
            </a>
          </nav>

          {/* Actions */}
          <div className="hidden md:flex items-center gap-3">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
            >
              <LogIn className="w-4 h-4 text-indigo-600" />
              Staff & Parent Portal
            </Link>

            <button
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-bold text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 shadow-md shadow-indigo-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              Apply Online
            </button>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden p-2.5 rounded-xl text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Dropdown */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-6 space-y-4">
            <a
              href="#programs"
              onClick={() => setIsMobileMenuOpen(false)}
              className="block font-medium text-slate-700 dark:text-slate-200 py-1"
            >
              Programs
            </a>
            <a
              href="#facilities"
              onClick={() => setIsMobileMenuOpen(false)}
              className="block font-medium text-slate-700 dark:text-slate-200 py-1"
            >
              Smart Campus
            </a>
            <a
              href="#calculator"
              onClick={() => setIsMobileMenuOpen(false)}
              className="block font-medium text-slate-700 dark:text-slate-200 py-1"
            >
              Tuition Fees
            </a>
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <Link
                href="/login"
                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-bold text-sm text-slate-800 bg-slate-100"
              >
                <LogIn className="w-4 h-4 text-indigo-600" />
                Staff & Parent Portal
              </Link>
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  setIsModalOpen(true);
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-bold text-sm text-white bg-indigo-600"
              >
                Apply Online <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </header>

      <AdmissionModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </>
  );
}
