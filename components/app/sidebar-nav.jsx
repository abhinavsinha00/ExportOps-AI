'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Building2,
  Package,
  Settings,
  CreditCard,
  ShieldCheck,
  LogOut,
} from 'lucide-react';

const items = [
  { href: '/dashboard',  label: 'Dashboard',  icon: LayoutDashboard },
  { href: '/shipments',  label: 'Shipments',  icon: Package },
  { href: '/company',    label: 'Company',    icon: Building2 },
  { href: '/billing',    label: 'Billing',    icon: CreditCard, soon: true },
  { href: '/settings',   label: 'Settings',   icon: Settings,   soon: true },
  { href: '/admin',      label: 'Admin',      icon: ShieldCheck, soon: true },
];

export function SidebarNav({ planLabel, email }) {
  const pathname = usePathname();

  return (
    <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white print:hidden">
      <div className="h-16 flex items-center gap-2 px-5 border-b border-slate-200">
        <div className="h-7 w-7 rounded-md bg-slate-900 flex items-center justify-center">
          <span className="text-white text-sm font-bold">E</span>
        </div>
        <div>
          <div className="font-semibold text-sm tracking-tight text-slate-900 leading-none">ExportOps AI</div>
          <div className="text-[10px] uppercase tracking-widest text-slate-500 mt-1">{planLabel}</div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-0.5">
        {items.map(({ href, label, icon: Icon, soon }) => {
          const active = pathname === href || (href !== '/dashboard' && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={soon ? '#' : href}
              aria-disabled={soon}
              onClick={(e) => soon && e.preventDefault()}
              className={cn(
                'flex items-center justify-between gap-3 rounded-md px-3 py-2 text-sm transition-colors',
                active ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100',
                soon && 'opacity-50 cursor-not-allowed hover:bg-transparent'
              )}
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4 w-4" />
                {label}
              </span>
              {soon && <span className="text-[9px] uppercase tracking-wider text-slate-400 border border-slate-200 rounded px-1">Soon</span>}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-200 p-3">
        <div className="px-3 py-2">
          <div className="text-xs text-slate-500">Signed in as</div>
          <div className="text-sm text-slate-900 truncate">{email}</div>
        </div>
        <form action="/auth/signout" method="post">
          <button type="submit" className="mt-1 w-full flex items-center gap-2 rounded-md px-3 py-2 text-sm text-slate-700 hover:bg-slate-100">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </form>
      </div>
    </aside>
  );
}
