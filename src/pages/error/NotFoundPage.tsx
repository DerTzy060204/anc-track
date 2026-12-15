import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowLeft } from 'lucide-react';
import { Button } from '../../components/ui/button';

export function NotFoundPage() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="text-center">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-700">
          <AlertTriangle className="h-7 w-7" />
        </div>
        <p className="text-sm font-semibold text-primary-700">404</p>
        <h1 className="mt-2 text-3xl font-semibold text-neutral-900">Page not found</h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-neutral-500">
          The page may have moved or you may not have permission to access it.
        </p>
        <Button asChild className="mt-6">
          <Link to="/dashboard">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to dashboard
          </Link>
        </Button>
      </div>
    </main>
  );
}
