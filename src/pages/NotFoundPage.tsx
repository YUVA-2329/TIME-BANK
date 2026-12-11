import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
      <Card className="max-w-md p-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent-600">404</p>
        <h1 className="mt-2 text-xl font-semibold text-ink">Page not found</h1>
        <p className="mt-1.5 text-sm text-ink-muted">The page you are looking for does not exist in TIME BANK.</p>
        <div className="mt-5 flex justify-center gap-2">
          <Link to="/">
            <Button variant="secondary" size="sm">
              Home
            </Button>
          </Link>
          <Link to="/overview">
            <Button variant="primary" size="sm">
              Dashboard
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
