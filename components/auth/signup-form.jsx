'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

export function SignupForm() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      if (data.session) {
        // Email confirmation disabled → session is ready, go onboard the company.
        toast.success('Account created. Set up your company next.');
        router.push('/company?onboarding=1');
        router.refresh();
      } else {
        // Email confirmation enabled → user must confirm before login.
        toast.success('Check your email to confirm your account.');
        router.push('/login');
      }
    } catch (err) {
      toast.error('Unable to sign up. Check your Supabase configuration.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="fullName">Full name</Label>
        <Input id="fullName" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Rohit Patel" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="email">Work email</Label>
        <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" autoComplete="email" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">Password</Label>
        <Input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" autoComplete="new-password" />
      </div>
      <Button type="submit" disabled={loading} className="w-full bg-slate-900 hover:bg-slate-800 h-10">
        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Create account
      </Button>
      <p className="text-xs text-slate-500 leading-relaxed text-center">
        By creating an account you agree to our Terms and Privacy. A 7-day free trial with 3 shipments is included.
      </p>
      <p className="text-sm text-slate-600 text-center">
        Already have an account? <Link href="/login" className="text-slate-900 font-medium hover:underline">Sign in</Link>
      </p>
    </form>
  );
}
