'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/auth-context';
import {
  GraduationCap,
  Mail,
  Lock,
  ArrowRight,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';

export default function LoginPage() {
  const { signInWithEmail, isLoading } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const result = await signInWithEmail(email, password);
    if (!result.success) {
      const msg =
        typeof result.error === 'string'
          ? result.error
          : (result.error as any)?.message || 'Invalid credentials or connection error.';
      setErrorMessage(msg);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-between hero-gradient relative p-4 sm:p-8">
      {/* Top Bar */}
      <div className="max-w-7xl w-full mx-auto flex items-center justify-between z-10">
        <Link href="/" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-500 to-amber-400 flex items-center justify-center text-white font-bold shadow-lg">
            <GraduationCap className="w-6 h-6" />
          </div>
          <span className="text-xl font-extrabold tracking-tight">Prathibha PMS</span>
        </Link>

        <Link
          href="/"
          className="text-xs font-semibold text-slate-400 hover:text-white transition-colors"
        >
          ← Back to Main Website
        </Link>
      </div>

      {/* Main Container */}
      <div className="max-w-md w-full mx-auto my-auto pt-8 pb-12 z-10 space-y-6">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-300 text-xs font-bold uppercase tracking-wider mb-3 border border-indigo-500/20">
            <ShieldCheck className="w-4 h-4 text-indigo-400" /> Secure System Sign In
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            Prathibha Preschool Portal
          </h1>
          <p className="text-slate-400 text-xs mt-2">
            Enter your credentials to access your administrative or staff workspace.
          </p>
        </div>

        {/* Error Alert Banner */}
        {errorMessage && errorMessage !== '{}' && errorMessage !== '[object Object]' && (
          <div className="p-4 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-200 text-xs font-bold flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <div>{String(errorMessage)}</div>
          </div>
        )}

        {/* Sign In Form */}
        <div className="bg-slate-900/90 backdrop-blur-xl border border-slate-800 rounded-3xl p-8 shadow-2xl space-y-5">
          <form onSubmit={handleSignIn} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  placeholder="e.g. admin@prathibha.lk"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-2xl text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-2xl text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 transition-all mt-4 flex items-center justify-center gap-2"
            >
              {isLoading ? 'Authenticating...' : 'Sign In to Portal'} <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-4 border-t border-slate-800/80 text-center text-[11px] text-slate-500">
            For account access or new staff enrollment, contact your System Administrator.
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="text-center text-xs text-slate-500 z-10">
        Prathibha Pre-School Management System • Production Portal
      </div>
    </div>
  );
}
