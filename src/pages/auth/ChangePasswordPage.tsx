import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { toast } from '../../hooks/use-toast';
import { useAuthStore } from '../../store/authStore';

const schema = z.object({
  newPassword: z.string()
    .min(12, 'Use at least 12 characters.')
    .max(128)
    .regex(/[a-z]/, 'Include a lowercase letter.')
    .regex(/[A-Z]/, 'Include an uppercase letter.')
    .regex(/[0-9]/, 'Include a number.')
    .regex(/[^A-Za-z0-9]/, 'Include a symbol.'),
  confirmPassword: z.string(),
}).refine((value) => value.newPassword === value.confirmPassword, {
  path: ['confirmPassword'],
  message: 'Passwords do not match.',
});

type FormValues = z.infer<typeof schema>;

function dashboardPath(role?: string): string {
  switch (role) {
    case 'admin': return '/dashboard/admin';
    case 'doctor': return '/dashboard/doctor';
    case 'healthcare_worker': return '/dashboard/hcw';
    case 'lab_staff': return '/dashboard/lab';
    case 'patient': return '/dashboard/patient';
    default: return '/login';
  }
}

export function ChangePasswordPage() {
  const { changePassword, user, logout } = useAuthStore();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async ({ newPassword }: FormValues) => {
    try {
      await changePassword(undefined, newPassword);
      toast({ title: 'Password updated', description: 'Your new password is now active.' });
      navigate(dashboardPath(user?.role), { replace: true });
    } catch (error) {
      toast({
        title: 'Unable to update password',
        description: error instanceof Error ? error.message : 'Please try again.',
        variant: 'destructive',
      });
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle>Change your password</CardTitle>
          <CardDescription>
            Set a strong password to continue. Use at least 12 characters with uppercase, lowercase, a number, and a symbol.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              label="New password"
              type="password"
              autoComplete="new-password"
              {...register('newPassword')}
              error={errors.newPassword?.message}
            />
            <Input
              label="Confirm new password"
              type="password"
              autoComplete="new-password"
              {...register('confirmPassword')}
              error={errors.confirmPassword?.message}
            />
            <div className="flex justify-between gap-3">
              <Button type="button" variant="outline" onClick={() => void logout().finally(() => navigate('/login'))}>
                Sign out
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Saving…' : 'Save password'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
