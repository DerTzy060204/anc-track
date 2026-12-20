import * as React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  Check,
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
  Circle,
} from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { notificationService } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import type { Notification, NotificationFeed, UserRole } from '../../types';
import { AvatarWithFallback } from '../ui/avatar-initials';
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
import { toast } from '../../hooks/use-toast';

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
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const notificationKey = ['notifications', user?.id] as const;
  const notificationsQuery = useQuery({
    queryKey: notificationKey,
    queryFn: () => notificationService.getAll(),
    enabled: !!user,
    refetchInterval: 5_000,
  });
  const markNotificationRead = useMutation({
    mutationFn: (id: string) => notificationService.markAsRead(id),
    onSuccess: (updatedNotification) => {
      queryClient.setQueryData<NotificationFeed>(notificationKey, (feed) => {
        if (!feed) return feed;
        const previousNotification = feed.notifications.find(({ id }) => id === updatedNotification.id);
        const becameRead = !!previousNotification && !previousNotification.readAt && !!updatedNotification.readAt;
        return {
          notifications: feed.notifications.map((notification) =>
            notification.id === updatedNotification.id ? updatedNotification : notification,
          ),
          unreadCount: Math.max(0, feed.unreadCount - (becameRead ? 1 : 0)),
        };
      });
    },
  });

  if (!user) return null;
  const notifications = notificationsQuery.data?.notifications ?? [];
  const unreadCount = notificationsQuery.data?.unreadCount ?? 0;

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

  const openNotification = async (notification: Notification) => {
    try {
      if (!notification.readAt) {
        await markNotificationRead.mutateAsync(notification.id);
      }

      const targetPath = notification.targetPath;
      const safeTargetPath = targetPath?.startsWith('/') && !targetPath.startsWith('//')
        ? targetPath
        : notification.patientId
          ? `/patients/${encodeURIComponent(notification.patientId)}${
              notification.visitId ? `/visits/${encodeURIComponent(notification.visitId)}` : ''
            }`
          : null;
      if (safeTargetPath) navigate(safeTargetPath);
    } catch (error) {
      toast({
        title: 'Unable to open notification',
        description: error instanceof Error ? error.message : 'Please try again.',
        variant: 'destructive',
      });
    }
  };

  const notificationIcon = (type: string) => {
    if (type.includes('risk') || type.includes('warning')) return AlertTriangle;
    if (type.includes('lab')) return FlaskConical;
    if (type.includes('visit')) return CalendarClock;
    return Bell;
  };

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
                  aria-label={`Notifications, ${unreadCount} unread`}
                >
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger-600 px-1 text-[10px] font-semibold text-white">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" sideOffset={8} className="max-h-[min(32rem,calc(100vh-6rem))] w-80 max-w-[calc(100vw-24px)] overflow-y-auto bg-white p-1.5">
                <DropdownMenuLabel className="flex items-center justify-between px-3 py-2">
                  <span>Notifications</span>
                  <span className="rounded-full bg-primary-50 px-2 py-0.5 text-[11px] font-semibold text-primary-700">
                    {unreadCount} unread
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {notificationsQuery.isLoading ? (
                  <p className="px-3 py-4 text-sm text-neutral-500">Loading notifications...</p>
                ) : notificationsQuery.isError ? (
                  <p className="px-3 py-4 text-sm text-danger-600">Unable to load notifications.</p>
                ) : notifications.length === 0 ? (
                  <p className="px-3 py-4 text-sm text-neutral-500">You&apos;re all caught up.</p>
                ) : notifications.map((notification) => {
                  const Icon = notificationIcon(notification.type.toLowerCase());
                  return (
                    <DropdownMenuItem
                      key={notification.id}
                      className="items-start gap-3 px-3 py-3"
                      onSelect={() => void openNotification(notification)}
                    >
                      <span className={cn(
                        'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                        notification.readAt
                          ? 'bg-neutral-100 text-neutral-500'
                          : 'bg-primary-50 text-primary-700',
                      )}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <span className={cn(
                            'block text-sm',
                            notification.readAt ? 'font-normal text-neutral-700' : 'font-semibold text-neutral-900',
                          )}>
                            {notification.title}
                          </span>
                          {notification.readAt
                            ? <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-400" aria-label="Read" />
                            : <Circle className="mt-1 h-2 w-2 shrink-0 fill-primary-600 text-primary-600" aria-label="Unread" />}
                        </span>
                        <span className="mt-0.5 block text-xs text-neutral-500">{notification.message}</span>
                        <span className="mt-1 block text-[11px] text-neutral-400">
                          {new Intl.DateTimeFormat(undefined, { dateStyle: 'short', timeStyle: 'short' })
                            .format(new Date(notification.createdAt))}
                        </span>
                      </span>
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="h-11 gap-2 rounded-full px-1.5 pr-2"
                  aria-label="Open user menu"
                >
                  <AvatarWithFallback
                    name={formatDisplayName(user.name, user.role)}
                    src={user.avatar}
                    size="md"
                  />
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
