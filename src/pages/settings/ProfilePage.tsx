// Profile Page

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Camera, LogOut, Monitor, Moon, Sun } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { SelectField } from '../../components/ui/select';
import { Checkbox } from '../../components/ui/checkbox';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui/tabs';
import { Separator } from '../../components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '../../components/ui/avatar';
import { Badge } from '../../components/ui/badge';
import { useAuthStore } from '../../store/authStore';
import { toast } from '../../hooks/use-toast';
import { ROUTES } from '../../constants';
import { AvatarInitials } from '../../components/ui/avatar-initials';
import { RoleBadge } from '../../components/ui/role-badge';

const profileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email'),
  facilityId: z.string().optional(),
  licenseNumber: z.string().optional(),
  ptrNumber: z.string().optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().optional(),
  confirmPassword: z.string().optional(),
}).superRefine((data, context) => {
  if (!data.newPassword) return;
  if (
    data.newPassword.length < 12 ||
    !/[a-z]/.test(data.newPassword) ||
    !/[A-Z]/.test(data.newPassword) ||
    !/[0-9]/.test(data.newPassword) ||
    !/[^A-Za-z0-9]/.test(data.newPassword)
  ) {
    context.addIssue({
      code: 'custom',
      message: 'Use 12+ characters with uppercase, lowercase, a number, and a symbol.',
      path: ['newPassword'],
    });
  }
  if (!data.currentPassword) {
    context.addIssue({ code: 'custom', message: 'Enter your current password', path: ['currentPassword'] });
  }
  if (data.newPassword !== data.confirmPassword) {
    context.addIssue({ code: 'custom', message: 'Passwords do not match', path: ['confirmPassword'] });
  }
});

type ProfileFormData = z.infer<typeof profileSchema>;

const notificationSchema = z.object({
  emailNotifications: z.boolean(),
  smsNotifications: z.boolean(),
  appointmentReminders: z.boolean(),
  labAlerts: z.boolean(),
  highRiskAlerts: z.boolean(),
  weeklyReports: z.boolean(),
});

type NotificationFormData = z.infer<typeof notificationSchema>;

function getNotificationDefaults(userId?: string): NotificationFormData {
  const defaults: NotificationFormData = {
    emailNotifications: true,
    smsNotifications: false,
    appointmentReminders: true,
    labAlerts: true,
    highRiskAlerts: true,
    weeklyReports: false,
  };
  if (!userId) return defaults;

  const stored = localStorage.getItem(`anc_track_profile_notifications_${userId}`);
  if (!stored) return defaults;

  try {
    const parsed = notificationSchema.safeParse(JSON.parse(stored));
    return parsed.success ? parsed.data : defaults;
  } catch {
    return defaults;
  }
}

export function ProfilePage() {
  const { user, updateUser, logout } = useAuthStore();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('profile');
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  
  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.LOGIN);
  };
  
  const {
    register: registerProfile,
    handleSubmit: handleSubmitProfile,
    watch: watchProfile,
    reset: resetProfile,
    formState: { errors: profileErrors },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || '',
      email: user?.email || '',
      facilityId: user?.facilityId || '',
      licenseNumber: user?.licenseNumber || '',
      ptrNumber: user?.ptrNumber || '',
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });
  
  const {
    handleSubmit: handleSubmitNotif,
    watch: watchNotif,
    setValue: setValueNotif,
  } = useForm<NotificationFormData>({
    resolver: zodResolver(notificationSchema),
    defaultValues: getNotificationDefaults(user?.id),
  });
  
  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1024 * 1024) {
        toast({ title: 'Image is too large', description: 'Choose an image smaller than 1 MB.', variant: 'destructive' });
        e.target.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') setAvatarPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };
  
  const onSubmitProfile = async (data: ProfileFormData) => {
    if (!user) return;
    setIsSavingProfile(true);
    try {
      const updates = {
        name: data.name.trim(),
        email: data.email.trim().toLowerCase(),
        licenseNumber: data.licenseNumber?.trim() || undefined,
        ptrNumber: data.ptrNumber?.trim() || undefined,
        avatar: avatarPreview || user.avatar,
      };
      if (data.newPassword && data.currentPassword) {
        await updateUser(updates, {
          currentPassword: data.currentPassword,
          newPassword: data.newPassword,
        });
      } else {
        await updateUser(updates);
      }
      toast({ title: 'Profile updated successfully' });
      setAvatarPreview(null);
      resetProfile({ ...data, ...updates, currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      toast({
        title: 'Failed to update profile',
        description: error instanceof Error ? error.message : 'Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSavingProfile(false);
    }
  };
  
  const onSubmitNotifications = (data: NotificationFormData) => {
    if (!user) return;
    try {
      localStorage.setItem(`anc_track_profile_notifications_${user.id}`, JSON.stringify(data));
      toast({ title: 'Notification preferences saved' });
    } catch (error) {
      toast({
        title: 'Failed to save notification preferences',
        description: error instanceof Error ? error.message : 'Please try again.',
        variant: 'destructive',
      });
    }
  };
  
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Profile Settings</h1>
        <p className="text-muted-foreground">Manage your account settings and preferences</p>
      </div>
      
      {/* Profile Header */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-6">
            <div className="relative">
              <Avatar className="h-24 w-24">
                <AvatarImage src={avatarPreview || user?.avatar || undefined} alt={user?.name} />
                <AvatarFallback className="text-3xl">
                  <AvatarInitials name={user?.name || 'User'} size="xl" />
                </AvatarFallback>
              </Avatar>
              <label className="absolute bottom-0 right-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-700 shadow-sm hover:bg-neutral-50" title="Change profile photo">
                <Camera className="h-4 w-4" aria-hidden="true" />
                <input type="file" accept="image/*" onChange={handleAvatarChange} className="sr-only" />
              </label>
            </div>
            <div className="flex-1">
              <h2 className="text-2xl font-bold">{user?.name}</h2>
              <p className="text-muted-foreground">{user?.email}</p>
              <div className="flex items-center gap-3 mt-2">
                {user && <RoleBadge role={user.role} size="sm" />}
                {user?.licenseNumber && <Badge variant="secondary">License: {user.licenseNumber}</Badge>}
                {user?.ptrNumber && <Badge variant="secondary">PTR: {user.ptrNumber}</Badge>}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="preferences">Preferences</TabsTrigger>
        </TabsList>
        
        {/* Profile Tab */}
        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitProfile(onSubmitProfile)} className="space-y-4">
                <Input
                  label="Full Name *"
                  {...registerProfile('name')}
                  error={profileErrors.name?.message}
                />
                <Input
                  label="Email *"
                  type="email"
                  {...registerProfile('email')}
                  error={profileErrors.email?.message}
                />
                {user?.role !== 'patient' && (
                  <Input
                    label="Facility ID"
                    {...registerProfile('facilityId')}
                    error={profileErrors.facilityId?.message}
                    disabled
                  />
                )}
                <Separator />
                <div className="grid gap-4 sm:grid-cols-2">
                  {user?.role === 'doctor' && (
                    <>
                      <Input
                        label="License Number"
                        {...registerProfile('licenseNumber')}
                        error={profileErrors.licenseNumber?.message}
                      />
                      <Input
                        label="PTR Number"
                        {...registerProfile('ptrNumber')}
                        error={profileErrors.ptrNumber?.message}
                      />
                    </>
                  )}
                </div>
                <Button type="submit" loading={isSavingProfile}>Save Changes</Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Security Tab */}
        <TabsContent value="security">
          <Card>
            <CardHeader>
              <CardTitle>Password & Security</CardTitle>
              <CardDescription>Change your password and manage security settings</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitProfile(onSubmitProfile)} className="space-y-4">
                <Input
                  label="Current Password"
                  type="password"
                  {...registerProfile('currentPassword')}
                  error={profileErrors.currentPassword?.message}
                />
                <Input
                  label="New Password"
                  type="password"
                  {...registerProfile('newPassword')}
                  error={profileErrors.newPassword?.message}
                />
                <Input
                  label="Confirm New Password"
                  type="password"
                  {...registerProfile('confirmPassword')}
                  error={profileErrors.confirmPassword?.message}
                />
                <Button type="submit" disabled={!watchProfile('newPassword')}>
                  Update Password
                </Button>
              </form>
              
              <Separator className="my-6" />
              
              <div className="space-y-4">
                <h4 className="font-medium">Two-Factor Authentication</h4>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Enable 2FA</p>
                    <p className="text-sm text-muted-foreground">Add an extra layer of security to your account</p>
                  </div>
                  <Button variant="outline">Enable</Button>
                </div>
              </div>
              
              <Separator className="my-6" />
              
              <div className="flex items-center justify-between p-4 bg-red-50 border border-red-200 rounded-lg">
                <div>
                  <p className="font-medium text-red-800">Danger Zone</p>
                  <p className="text-sm text-red-600">Sign out of all sessions</p>
                </div>
                <Button variant="destructive" onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign Out Everywhere
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Notifications Tab */}
        <TabsContent value="notifications">
          <Card>
            <CardHeader>
              <CardTitle>Notification Preferences</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitNotif(onSubmitNotifications)} className="space-y-6">
                <div className="space-y-4">
                  <h4 className="font-medium">Email Notifications</h4>
                  <div className="space-y-2 ml-4">
                    <Checkbox
                      label="All email notifications"
                      checked={watchNotif('emailNotifications')}
                      onCheckedChange={(checked) => setValueNotif('emailNotifications', checked === true)}
                    />
                    <Checkbox
                      label="Appointment reminders"
                      checked={watchNotif('appointmentReminders')}
                      onCheckedChange={(checked) => setValueNotif('appointmentReminders', checked === true)}
                    />
                    <Checkbox
                      label="Lab result alerts"
                      checked={watchNotif('labAlerts')}
                      onCheckedChange={(checked) => setValueNotif('labAlerts', checked === true)}
                    />
                    <Checkbox
                      label="High-risk patient alerts"
                      checked={watchNotif('highRiskAlerts')}
                      onCheckedChange={(checked) => setValueNotif('highRiskAlerts', checked === true)}
                    />
                    <Checkbox
                      label="Weekly summary reports"
                      checked={watchNotif('weeklyReports')}
                      onCheckedChange={(checked) => setValueNotif('weeklyReports', checked === true)}
                    />
                  </div>
                </div>
                
                <Separator />
                
                <div className="space-y-4">
                  <h4 className="font-medium">SMS Notifications</h4>
                  <div className="space-y-2 ml-4">
                    <Checkbox
                      label="Enable SMS notifications"
                      checked={watchNotif('smsNotifications')}
                      onCheckedChange={(checked) => setValueNotif('smsNotifications', checked === true)}
                    />
                  </div>
                </div>
                
                <Button type="submit">Save Preferences</Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Preferences Tab */}
        <TabsContent value="preferences">
          <Card>
            <CardHeader>
              <CardTitle>Display Preferences</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h4 className="font-medium">Theme</h4>
                <div className="grid gap-4 sm:grid-cols-3">
                  {['light', 'dark', 'system'].map((theme) => (
                    <Button
                      key={theme}
                      variant="outline"
                      className="h-24 flex flex-col items-center justify-center gap-2"
                    >
                      {theme === 'light' && <Sun className="h-8 w-8" />}
                      {theme === 'dark' && <Moon className="h-8 w-8" />}
                      {theme === 'system' && <Monitor className="h-8 w-8" />}
                      <span className="capitalize">{theme}</span>
                    </Button>
                  ))}
                </div>
              </div>
              
              <Separator />
              
              <div className="space-y-4">
                <h4 className="font-medium">Language</h4>
                <SelectField
                  options={[
                    { value: 'en', label: 'English' },
                    { value: 'fil', label: 'Filipino' },
                  ]}
                  defaultValue="en"
                />
              </div>
              
              <Separator />
              
              <div className="space-y-4">
                <h4 className="font-medium">Display Options</h4>
                <div className="space-y-2 ml-4">
                  <Checkbox label="Compact mode (denser tables)" />
                  <Checkbox label="Show animations" defaultChecked />
                  <Checkbox label="Auto-play videos" />
                  <Checkbox label="High contrast mode" />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
