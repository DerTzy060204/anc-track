import { useState } from 'react';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { ArrowLeft, Hospital, Mail } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { authApi } from '../../services/serverApi';
import { ROUTES } from '../../constants';

const forgotPasswordSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
});

type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;

export function ForgotPasswordPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async ({ email }: ForgotPasswordFormData) => {
    setIsLoading(true);
    setSubmitError('');
    try {
      await authApi.requestPasswordReset(email.trim().toLowerCase());
      setSubmitted(true);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Unable to request a password reset. Try again later.');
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
        <CardTitle className="text-2xl">Forgot your password?</CardTitle>
        <CardDescription>Enter the email address associated with your ANC-Track account.</CardDescription>
      </CardHeader>
      <CardContent>
        {submitted ? (
          <div className="space-y-4 text-center">
            <p className="rounded-md border border-success-300 bg-success-100 p-3 text-sm text-success-800">
              If an active account uses that email, password reset instructions will be sent.
            </p>
            <p className="text-sm text-muted-foreground">
              Check your inbox and spam folder. The reset link expires in 30 minutes.
            </p>
            <Button asChild className="w-full">
              <Link to={ROUTES.LOGIN}>Return to sign in</Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="reset-email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  placeholder="Enter your email"
                  className="pl-10"
                  {...register('email')}
                  error={errors.email?.message}
                  disabled={isLoading}
                />
              </div>
            </div>
            {submitError && (
              <p role="alert" className="text-sm text-danger-700">{submitError}</p>
            )}
            <Button type="submit" className="w-full" size="lg" loading={isLoading}>
              Send reset link
            </Button>
          </form>
        )}
      </CardContent>
      {!submitted && (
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
