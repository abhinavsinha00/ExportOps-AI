import { Button } from '@/components/ui/button';
import Link from 'next/link';

export function EmptyState({ icon: Icon, title, description, ctaHref, ctaLabel }) {
  return (
    <div className="rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center">
      {Icon && (
        <div className="mx-auto h-10 w-10 rounded-md bg-slate-100 flex items-center justify-center text-slate-500">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <h3 className="mt-4 text-base font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 text-sm text-slate-600 max-w-md mx-auto">{description}</p>
      {ctaHref && (
        <div className="mt-5">
          <Button asChild className="bg-slate-900 hover:bg-slate-800">
            <Link href={ctaHref}>{ctaLabel}</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
