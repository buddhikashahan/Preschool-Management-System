'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import { UserRole } from '@/lib/types';
import {
  GraduationCap,
  Crown,
  Building2,
  UserCheck,
  Heart,
  LayoutDashboard,
  Users,
  School,
  ClipboardList,
  DollarSign,
  MessageSquare,
  Bell,
  LogOut,
  X,
  Settings,
  Receipt,
  Sparkles,
  User,
  Shield,
  ChevronRight,
} from 'lucide-react';

export interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const ROLE_NAV: Record<UserRole, NavItem[]> = {
  admin: [
    { label: 'System Overview', href: '/dashboard/admin', icon: LayoutDashboard },
    { label: 'Student Directory', href: '/dashboard/admin/students', icon: Users },
    { label: 'Staff & User Accounts', href: '/dashboard/admin/users', icon: Shield },
    { label: 'Admission Queue', href: '/dashboard/admin/admissions', icon: ClipboardList },
    { label: 'Classes & Batches', href: '/dashboard/admin/classes', icon: School },
    { label: 'Finance & Billing Ledger', href: '/dashboard/admin/billing', icon: DollarSign },
    { label: 'Events & Ceremonies', href: '/dashboard/admin/events', icon: Sparkles },
    { label: 'Announcements', href: '/dashboard/admin/announcements', icon: Bell },
    { label: 'Direct Messages', href: '/dashboard/admin/messages', icon: MessageSquare },
    { label: 'System Settings', href: '/dashboard/admin/settings', icon: Settings },
    { label: 'My Profile', href: '/dashboard/profile', icon: User },
  ],
  manager: [
    { label: 'Branch Dashboard', href: '/dashboard/manager', icon: LayoutDashboard },
    { label: 'Admission Queue', href: '/dashboard/manager/admissions', icon: ClipboardList },
    { label: 'Student Roster', href: '/dashboard/manager/students', icon: Users },
    { label: 'Classes & Batches', href: '/dashboard/manager/classes', icon: School },
    { label: 'Finance & Billing Ledger', href: '/dashboard/manager/billing', icon: DollarSign },
    { label: 'Events & Ceremonies', href: '/dashboard/manager/events', icon: Sparkles },
    { label: 'Announcements', href: '/dashboard/manager/announcements', icon: Bell },
    { label: 'Direct Messages', href: '/dashboard/manager/messages', icon: MessageSquare },
    { label: 'My Profile', href: '/dashboard/profile', icon: User },
  ],
  teacher: [
    { label: 'Classroom Hub', href: '/dashboard/teacher', icon: LayoutDashboard },
    { label: 'Daily Attendance', href: '/dashboard/teacher/attendance', icon: UserCheck },
    { label: 'Activity Logger', href: '/dashboard/teacher/logger', icon: ClipboardList },
    { label: 'Direct Messages', href: '/dashboard/teacher/messages', icon: MessageSquare },
    { label: 'My Profile', href: '/dashboard/profile', icon: User },
  ],
  parent: [
    { label: "My Child's Feed", href: '/dashboard/parent', icon: Heart },
    { label: 'Invoices & Pay', href: '/dashboard/parent/billing', icon: DollarSign },
    { label: 'Health & Medical', href: '/dashboard/parent/health', icon: UserCheck },
    { label: 'Direct Messages', href: '/dashboard/parent/chat', icon: MessageSquare },
    { label: 'My Profile', href: '/dashboard/profile', icon: User },
  ],
};

export const ROLE_THEMES: Record<UserRole, { badge: string; icon: any; title: string }> = {
  admin: { badge: 'bg-rose-500/10 text-rose-600 border-rose-200 dark:border-rose-900', icon: Crown, title: 'Administrator' },
  manager: { badge: 'bg-amber-500/10 text-amber-600 border-amber-200 dark:border-amber-900', icon: Building2, title: 'Branch Manager' },
  teacher: { badge: 'bg-emerald-500/10 text-emerald-600 border-emerald-200 dark:border-emerald-900', icon: UserCheck, title: 'Classroom Teacher' },
  parent: { badge: 'bg-indigo-500/10 text-indigo-600 border-indigo-200 dark:border-indigo-900', icon: Heart, title: 'Parent Portal' },
};

interface SidebarProps {
  isMobileOpen: boolean;
  setIsMobileOpen: (open: boolean) => void;
}

export function Sidebar({ isMobileOpen, setIsMobileOpen }: SidebarProps) {
  const { role, user, logout } = useAuth();
  const pathname = usePathname();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const currentRole: UserRole = React.useMemo(() => {
    if (user?.role) return user.role;
    if (role) return role;
    if (pathname.startsWith('/dashboard/teacher')) return 'teacher';
    if (pathname.startsWith('/dashboard/manager')) return 'manager';
    if (pathname.startsWith('/dashboard/parent')) return 'parent';
    if (pathname.startsWith('/dashboard/admin')) return 'admin';
    return 'admin';
  }, [pathname, role, user]);

  const navItems = ROLE_NAV[currentRole] || ROLE_NAV.admin;
  const theme = ROLE_THEMES[currentRole] || ROLE_THEMES.admin;
  const RoleIcon = theme.icon || GraduationCap;

  const isActive = (href: string) => {
    const exactRoots = ['/dashboard/admin', '/dashboard/manager', '/dashboard/teacher', '/dashboard/parent'];
    if (exactRoots.includes(href)) return pathname === href;
    return pathname === href || pathname.startsWith(href + '/');
  };

  const NavLinks = ({ onLinkClick }: { onLinkClick?: () => void }) => {
    if (!mounted) {
      return (
        <div className="space-y-2 py-1 px-1 animate-pulse">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-9 bg-slate-100 dark:bg-slate-800/60 rounded-xl w-full" />
          ))}
        </div>
      );
    }

    return (
      <nav className="space-y-0.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.label}
              href={item.href}
              onClick={onLinkClick}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all group ${
                active
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 transition-transform group-hover:scale-110 ${active ? 'text-white' : ''}`} />
              <span className="flex-1 truncate">{item.label}</span>
              {active && <ChevronRight className="w-3 h-3 opacity-70" />}
            </Link>
          );
        })}
      </nav>
    );
  };

  const userInitial = mounted ? (user?.full_name || user?.email || 'U').charAt(0).toUpperCase() : 'U';
  const userDisplayName = mounted ? (user?.full_name || 'User') : 'User';
  const userEmail = mounted ? (user?.email || '') : '';

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 sticky top-0 h-screen z-30 shrink-0">
        {/* Brand */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-800">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-amber-500 flex items-center justify-center text-white shadow-md shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <span className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white block leading-tight">
                Prathibha PMS
              </span>
              <span className="text-[9px] font-bold uppercase tracking-widest text-indigo-500 block">
                Preschool System
              </span>
            </div>
          </Link>
        </div>

        {/* Role Badge */}
        <div className="px-4 py-3">
          {mounted ? (
            <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border ${theme?.badge}`}>
              <RoleIcon className="w-3 h-3" />
              {theme?.title}
            </div>
          ) : (
            <div className="h-6 w-28 bg-slate-100 dark:bg-slate-800 rounded-full animate-pulse" />
          )}
        </div>

        {/* Nav */}
        <div className="flex-1 overflow-y-auto px-3 pb-3">
          <NavLinks />
        </div>

        {/* Sidebar Footer */}
        <div className="border-t border-slate-100 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-400">
            <span>Prathibha PMS v2.4</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500" title="System Online & Connected" />
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {isMobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm" onClick={() => setIsMobileOpen(false)}>
          <div className="w-64 bg-white dark:bg-slate-900 h-full flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-amber-500 flex items-center justify-center text-white">
                  <GraduationCap className="w-4 h-4" />
                </div>
                <span className="text-sm font-extrabold text-slate-900 dark:text-white">Prathibha PMS</span>
              </div>
              <button onClick={() => setIsMobileOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <div className="px-4 py-2.5">
              <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border ${theme?.badge}`}>
                <RoleIcon className="w-3 h-3" />
                {theme?.title}
              </div>
            </div>
            <div className="flex-1 overflow-y-auto px-3">
              <NavLinks onLinkClick={() => setIsMobileOpen(false)} />
            </div>
            <div className="border-t border-slate-100 dark:border-slate-800 p-3 space-y-1.5">
              <div className="flex items-center gap-2 px-2 py-1">
                <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-white text-[10px] font-bold">
                  {userInitial}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-bold text-slate-800 dark:text-white truncate">{user?.full_name || 'User'}</p>
                  <p className="text-[10px] text-slate-400 truncate">{user?.email}</p>
                </div>
              </div>
              <button onClick={logout} className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/20 transition-colors">
                <LogOut className="w-3.5 h-3.5" /> Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
