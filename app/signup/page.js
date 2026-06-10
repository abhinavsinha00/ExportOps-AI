import Link from 'next/link';
import { SignupForm } from '@/components/auth/signup-form';

export const metadata = { title: 'Start free trial · ExportOps AI' };

export default function SignupPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="container h-16 flex items-center">
          <Link href="/" className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-md bg-slate-900 flex items-center justify-center">
              <span className="text-white text-sm font-bold">E</span>
            </div>
            <span className="font-semibold tracking-tight text-slate-900">ExportOps AI</span>
          </Link>
        </div>
      </header>
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Start your free trial</h1>
          <p className="mt-1 text-sm text-slate-600">7 days · 3 shipments · No credit card</p>
          <div className="mt-8">
            <SignupForm />
          </div>
        </div>
      </main>
    </div>
  );
}
