import * as React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  Settings,
  ShieldCheck,
  Users,
  HeartPulse,
  X,
  User,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { Button } from '../ui/button';
import { AvatarInitials } from '../ui/avatar-initials';
import { RoleBadge } from '../ui/role-badge';
import { useAuthStore } from '../../store/authStore';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { user, isRole, logout } = useAuthStore();
  const location = useLocation();

  if (!user) return null;

  const getDashboardRoute = () => {
    switch (user.role) {
      case 'admin':
        return '/dashboard/admin';
      case 'doctor':
        return '/dashboard/doctor';
      case 'healthcare_worker':
        return '/dashboard/hcw';
      case 'lab_staff':
        return '/dashboard/lab';
      case 'patient':
        return '/dashboard/patient';
      default:
        return '/dashboard/patient';
    }
  };

  const navItems: Array<{
    name: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { name: 'Dashboard', href: getDashboardRoute(), icon: LayoutDashboard },
    ...((isRole('admin') || isRole('doctor') || isRole('healthcare_worker'))
      ? [{ name: 'Patients', href: '/patients', icon: HeartPulse }]
      : []),
    ...(isRole('admin')
      ? [
          { name: 'Users', href: '/settings/users', icon: Users },
          { name: 'Audit Logs', href: '/settings/audit-logs', icon: ClipboardCheck },
          { name: 'Settings', href: '/settings', icon: Settings },
        ]
      : []),
  ];

  return (
    <>
      <aside className="app-sidebar" aria-label="Primary navigation">
        <Link to={getDashboardRoute()} className="app-sidebar-brand">
          <span className="app-sidebar-brand-mark">
            <HeartPulse className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>ANC<span className="app-sidebar-brand-light">-Track</span></span>
        </Link>
        <p className="app-sidebar-section-label">WORKSPACE</p>
        <nav className="app-sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              location.pathname === item.href ||
              (item.href !== getDashboardRoute() && location.pathname.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.name}
                to={item.href}
                className={cn('app-sidebar-link', active && 'is-active')}
                aria-current={active ? 'page' : undefined}
              >
                <Icon className="h-[1.1rem] w-[1.1rem]" aria-hidden="true" />
                {item.name}
              </Link>
            );
          })}
        </nav>
        <div className="app-sidebar-profile">
          <Link to="/profile" className="app-sidebar-user">
            <AvatarInitials name={user.name} size="md" />
            <span className="app-sidebar-user-copy">
              <strong title={user.name}>{user.name}</strong>
              <RoleBadge
                role={user.role}
                size="sm"
                className="app-sidebar-role-badge"
              />
            </span>
          </Link>
        </div>
      </aside>
      {isOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-neutral-950/40 backdrop-blur-sm md:hidden"
          onClick={onClose}
          aria-label="Close navigation overlay"
        />
      )}
      <aside
        className={cn(
          'app-mobile-sidebar fixed inset-y-0 left-0 z-50 w-72 transform border-r border-neutral-200 bg-white transition-transform duration-200 md:hidden',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
        aria-label="Mobile navigation"
      >
        <div className="flex h-full flex-col">
          <div className="flex h-16 items-center justify-between border-b border-neutral-200 px-4">
            <Link
              to={getDashboardRoute()}
              className="flex items-center gap-2 text-lg font-semibold text-primary-700"
              onClick={onClose}
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-600 text-white">
                <ShieldCheck className="h-5 w-5" />
              </span>
              ANC-Track
            </Link>
            <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close menu">
              <X className="h-5 w-5" />
            </Button>
          </div>

          <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Mobile main navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                location.pathname === item.href ||
                (item.href !== getDashboardRoute() && location.pathname.startsWith(`${item.href}/`));
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  onClick={onClose}
                  className={cn(
                    'flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors',
                    active
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
                  )}
                  aria-current={active ? 'page' : undefined}
                >
                  <Icon className="h-5 w-5" />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-neutral-200 p-4">
            <div className="mb-3 flex items-center gap-3">
              <AvatarInitials name={user.name} size="md" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-neutral-900">{user.name}</p>
                <RoleBadge role={user.role} size="sm" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link to="/profile" onClick={onClose}>
                  <User className="mr-2 h-4 w-4" />
                  Profile
                </Link>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-danger-600 hover:bg-danger-50"
                onClick={() => {
                  void logout();
                  onClose();
                }}
              >
                <LogOut className="mr-2 h-4 w-4" />
                Log out
              </Button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
