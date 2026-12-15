import * as React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  User,
  Users,
  X,
  HeartPulse,
  ClipboardCheck,
  AlertTriangle,
  FlaskConical,
  CalendarClock,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { AvatarInitials } from '../ui/avatar-initials';
import { Button } from '../ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import { RoleBadge } from '../ui/role-badge';
import { cn } from '../../lib/utils';
import { Sidebar } from './Sidebar';
import type { UserRole } from '../../types';

function formatDisplayName(name: string, role: UserRole): string {
  if (role === 'doctor') return name;
  return name
    .replace(/^(Dr\.?|Doctor|Nurse|MedTech|Medical Technologist)\s+/i, '')
    .replace(/,\s*(MD|RN|RMT)$/i, '')
    .trim();
}

export function Header() {
  const { user, logout, isRole } = useAuthStore();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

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

  const navigation = [
    { name: 'Dashboard', href: getDashboardRoute(), icon: LayoutDashboard },
    ...(isRole('admin') || isRole('doctor') || isRole('healthcare_worker')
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
      <Sidebar isOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
      <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[120rem] items-center justify-between px-4 lg:px-6">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-label={mobileMenuOpen ? 'Close navigation' : 'Open navigation'}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
            <Link
              to={getDashboardRoute()}
              className="flex items-center gap-2 text-lg font-semibold text-primary-700"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-600 text-white">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="hidden sm:inline">ANC-Track</span>
            </Link>
          </div>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
            {navigation.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.href || location.pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={cn(
                    'flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors',
                    active
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
                  )}
                  aria-current={active ? 'page' : undefined}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="relative"
                  aria-label="Notifications, 3 unread"
                >
                  <Bell className="h-5 w-5" />
                  <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger-600 px-1 text-[10px] font-semibold text-white">
                    3
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" sideOffset={8} className="w-80 max-w-[calc(100vw-24px)] bg-white p-1.5">
                <DropdownMenuLabel className="flex items-center justify-between px-3 py-2">
                  <span>Notifications</span>
                  <span className="rounded-full bg-primary-50 px-2 py-0.5 text-[11px] font-semibold text-primary-700">
                    3 unread
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="items-start gap-3 px-3 py-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-danger-50 text-danger-600">
                    <AlertTriangle className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block text-sm font-medium text-neutral-900">High-risk patient alert</span>
                    <span className="mt-0.5 block text-xs text-neutral-500">Elevated blood pressure needs review</span>
                  </span>
                </DropdownMenuItem>
                <DropdownMenuItem className="items-start gap-3 px-3 py-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-700">
                    <FlaskConical className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block text-sm font-medium text-neutral-900">Lab results are ready</span>
                    <span className="mt-0.5 block text-xs text-neutral-500">Review recent ANC laboratory findings</span>
                  </span>
                </DropdownMenuItem>
                <DropdownMenuItem className="items-start gap-3 px-3 py-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-700">
                    <CalendarClock className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block text-sm font-medium text-neutral-900">ANC visit is overdue</span>
                    <span className="mt-0.5 block text-xs text-neutral-500">One scheduled visit requires follow-up</span>
                  </span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="h-11 gap-2 rounded-full px-1.5 pr-2"
                  aria-label="Open user menu"
                >
                  <AvatarInitials name={formatDisplayName(user.name, user.role)} size="md" />
                  <ChevronDown className="hidden h-4 w-4 text-neutral-400 sm:block" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" sideOffset={8} className="w-64 bg-white">
                <DropdownMenuLabel className="py-3">
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-neutral-900">
                      {formatDisplayName(user.name, user.role)}
                    </p>
                    {user.email && <p className="text-xs text-neutral-500">{user.email}</p>}
                    <RoleBadge role={user.role} size="sm" />
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/profile" className="w-full">
                    <User className="mr-2 h-4 w-4" />
                    Profile
                  </Link>
                </DropdownMenuItem>
                {isRole('admin') && (
                  <DropdownMenuItem asChild>
                    <Link to="/settings" className="w-full">
                      <Settings className="mr-2 h-4 w-4" />
                      Settings
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => void logout()}
                  className="text-danger-600 focus:bg-danger-50 focus:text-danger-700"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>
    </>
  );
}
