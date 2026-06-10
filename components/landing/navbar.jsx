import Link from 'next/link';
import { Button } from '@/components/ui/button';

export function LandingNavbar() {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/80 backdrop-blur">
      <div className="container flex h-16 items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-md bg-slate-900 flex items-center justify-center">
            <span className="text-white text-sm font-bold tracking-tight">E</span>
          </div>
          <span className="font-semibold tracking-tight text-slate-900">ExportOps AI</span>
          <span className="hidden sm:inline-flex ml-2 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-600">Beta</span>
        </Link>
        <nav className="hidden md:flex items-center gap-7 text-sm text-slate-600">
          <a href="#product" className="hover:text-slate-900">Product</a>
          <a href="#features" className="hover:text-slate-900">Features</a>
          <a href="#pricing" className="hover:text-slate-900">Pricing</a>
          <a href="#faq" className="hover:text-slate-900">FAQ</a>
        </nav>
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm"><Link href="/login">Sign in</Link></Button>
          <Button asChild size="sm" className="bg-slate-900 hover:bg-slate-800"><Link href="/signup">Start free trial</Link></Button>
        </div>
      </div>
    </header>
  );
}
