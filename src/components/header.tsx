'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/auth-context';
import { NotificationBell } from '@/components/notification-bell';
import { ROLE_THEMES } from '@/components/sidebar';
import { UserRole } from '@/lib/types';
import { usePathname } from 'next/navigation';
import { GraduationCap, Menu, X, LogOut, ChevronDown } from 'lucide-react';

interface HeaderProps {
  isMobileOpen: boolean;
  setIsMobileOpen: (open: boolean) => void;
}

export function Header({ isMobileOpen, setIsMobileOpen }: HeaderProps) {
  const { user, role, logout } = useAuth();
  const pathname = usePathname();
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const currentRole: UserRole = React.useMemo(() => {
    if (pathname.startsWith('/dashboard/teacher')) return 'teacher';
    if (pathname.startsWith('/dashboard/manager')) return 'manager';
    if (pathname.startsWith('/dashboard/parent')) return 'parent';
    if (pathname.startsWith('/dashboard/admin')) return 'admin';
    return role || 'admin';
  }, [pathname, role]);

  const theme = ROLE_THEMES[currentRole] || ROLE_THEMES.admin;
  const userDisplayName = mounted ? (user?.full_name || 'User') : 'User';
  const userEmail = mounted ? (user?.email || '') : '';
  const userAvatar = mounted ? (user?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100') : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100';

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <>
      {/* Mobile Header Bar */}
      <div className="md:hidden sticky top-0 z-40 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold">
            <GraduationCap className="w-5 h-5" />
          </div>
          <span className="font-extrabold text-sm text-slate-900 dark:text-white">Prathibha PMS</span>
        </Link>

        <div className="flex items-center gap-2">
          <NotificationBell />

          <button
            onClick={() => setIsMobileOpen(!isMobileOpen)}
            className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
          >
            {isMobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Top Header Bar for Desktop */}
      <div className="hidden md:flex items-center justify-between mb-6 pb-4 border-b border-slate-200/80 dark:border-slate-800/80">
        <div className={`px-3 py-1 capitalize text-xl font-bold`}>
          {mounted ? currentRole : 'Profile'} Dashboard
        </div>
        <div className="flex items-center gap-4">
          <NotificationBell />

          {/* Interactive Profile Avatar & Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
              className="flex items-center gap-2 p-1.5 rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors group"
            >
              <img
                src={userAvatar}
                alt={userDisplayName}
                className="w-9 h-9 rounded-full object-cover border-2 border-indigo-500 shadow-sm"
              />
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 max-w-[200px] truncate">
                {userDisplayName}
              </span>
              <ChevronDown className="w-4 h-4 text-slate-400 group-hover:text-slate-600 transition-transform duration-200" />
            </button>

            {/* Profile Dropdown Menu */}
            {isProfileMenuOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl z-50 p-4 space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
                {/* User Details */}
                <div className="flex items-center gap-3 dark:border-slate-800">
                  <img
                    src={userAvatar}
                    alt={userDisplayName}
                    className="w-10 h-10 rounded-full object-cover border-2 border-indigo-500 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">{userDisplayName}</h4>
                    <p className="text-[10px] text-slate-400 truncate">{userEmail}</p>
                    <span className="inline-block mt-1 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40">
                      {theme.title}
                    </span>
                  </div>
                </div>

      
                {/* Sign Out Button */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      logout();
                    }}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
