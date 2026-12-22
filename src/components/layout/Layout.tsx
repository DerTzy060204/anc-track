// Main Layout Component

import { ReactNode } from 'react';
import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { Breadcrumbs } from '../ui/breadcrumbs';
import { Toaster } from '../ui/toaster';
import heroImage from '../../assets/hero.png';

interface LayoutProps {
  children?: ReactNode;
  breadcrumbs?: Array<{ label: string; href?: string }>;
}

export function Layout({ children, breadcrumbs = [] }: LayoutProps) {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const resolvedBreadcrumbs =
    breadcrumbs.length > 0
      ? breadcrumbs
      : location.pathname === '/dashboard'
        ? []
        : location.pathname.includes('/patients')
          ? [{ label: 'Patients', href: '/patients' }]
          : location.pathname.includes('/settings/users')
            ? [{ label: 'Settings', href: '/settings' }, { label: 'Users' }]
            : location.pathname.includes('/settings/audit-logs')
              ? [{ label: 'Settings', href: '/settings' }, { label: 'Audit Logs' }]
              : location.pathname.includes('/settings')
                ? [{ label: 'Settings' }]
                : [];

  return (
    <div className="layout">
      <div className="app-sidebar-slot no-print">
        <Sidebar isOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
      </div>
      <div className="app-workspace">
        <div className="no-print">
          <Header
            menuOpen={mobileMenuOpen}
            onMenuClick={() => setMobileMenuOpen((open) => !open)}
          />
        </div>
        {resolvedBreadcrumbs.length > 0 && (
          <div className="app-breadcrumbs no-print">
            <Breadcrumbs
              items={resolvedBreadcrumbs}
              className="mx-auto max-w-[120rem] px-4 py-2.5 lg:px-6"
            />
          </div>
        )}
        <main className="main-content app-content" id="main-content">
          {children}
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export function AuthLayout({ children }: LayoutProps) {
  return (
    <div className="auth-layout grid min-h-screen bg-neutral-50 lg:grid-cols-[minmax(0,1fr)_560px] 2xl:grid-cols-[minmax(0,1fr)_640px]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-primary-900 via-primary-800 to-primary-700 p-12 text-white lg:flex">
        <img
          src={heroImage}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-12 -right-10 w-[min(48vw,620px)] opacity-25 mix-blend-screen"
        />
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <span className="text-xl font-semibold">ANC-Track</span>
        </div>
        <div className="relative z-10 max-w-xl">
          <p className="text-3xl font-semibold leading-tight">
            Clinical clarity for every antenatal visit.
          </p>
          <p className="mt-4 text-sm text-primary-100">
            Secure patient records, coordinated care, and Philippine antenatal health workflows in one calm workspace.
          </p>
        </div>
        <p className="relative z-10 text-xs text-primary-200">Antenatal Health Examination System</p>
      </aside>
      <main className="flex min-h-screen items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-lg">{children}</div>
      </main>
      <Toaster />
    </div>
  );
}