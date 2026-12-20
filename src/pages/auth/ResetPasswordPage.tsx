import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { ArrowLeft, Hospital, LockKeyhole } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { authApi } from '../../services/serverApi';
import { ROUTES } from '../../constants';

const resetPasswordSchema = z.object({
  newPassword: z.string()
    .min(12, 'Use at least 12 characters.')
    .max(128, 'Password must not exceed 128 characters.')
    .regex(/[a-z]/, 'Include a lowercase letter.')
    .regex(/[A-Z]/, 'Include an uppercase letter.')
    .regex(/[0-9]/, 'Include a number.')
    .regex(/[^A-Za-z0-9]/, 'Include a symbol.'),
  confirmPassword: z.string(),
}).refine((value) => value.newPassword === value.confirmPassword, {
  message: 'Passwords do not match.',
  path: ['confirmPassword'],
});

type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';
  const [isLoading, setIsLoading] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  });

  const onSubmit = async ({ newPassword }: ResetPasswordFormData) => {
    setIsLoading(true);
    setSubmitError('');
    try {
      await authApi.resetPassword(token, newPassword);
      setIsComplete(true);
      navigate(ROUTES.RESET_PASSWORD, { replace: true });
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Unable to reset your password. Request a new link.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="mx-auto w-full max-w-lg">
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary-100">
          <Hospital className="h-7 w-7 text-primary-600" />
        </div>
        <CardTitle className="text-2xl">{isComplete ? 'Password reset complete' : 'Set a new password'}</CardTitle>
        <CardDescription>
          {isComplete
            ? 'Your password has been updated. Sign in with your new password.'
            : 'Choose a strong password that you have not used before.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isComplete ? (
          <Button asChild className="w-full">
            <Link to={ROUTES.LOGIN}>Return to sign in</Link>
          </Button>
        ) : !token ? (
          <div className="space-y-4">
            <p role="alert" className="text-sm text-danger-700">This password reset link is invalid or has expired.</p>
            <Button asChild className="w-full">
              <Link to={ROUTES.FORGOT_PASSWORD}>Request a new reset link</Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new-password">New password</Label>
              <div className="relative">
                <LockKeyhole className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Enter a new password"
                  className="pl-10"
                  {...register('newPassword')}
                  error={errors.newPassword?.message}
                  disabled={isLoading}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirm new password</Label>
              <Input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                placeholder="Re-enter your new password"
                {...register('confirmPassword')}
                error={errors.confirmPassword?.message}
                disabled={isLoading}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Use at least 12 characters, including uppercase and lowercase letters, a number, and a symbol.
            </p>
            {submitError && (
              <p role="alert" className="text-sm text-danger-700">{submitError}</p>
            )}
            <Button type="submit" className="w-full" size="lg" loading={isLoading}>
              Reset password
            </Button>
          </form>
        )}
      </CardContent>
      {!isComplete && (
        <CardFooter className="justify-center">
          <Link to={ROUTES.LOGIN} className="inline-flex items-center gap-2 text-sm text-primary-700 hover:underline">
            <ArrowLeft className="h-4 w-4" />
            Back to sign in
          </Link>
        </CardFooter>
      )}
    </Card>
  );
}
