import Link from 'next/link';
import { LandingNavbar } from '@/components/landing/navbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Check, FileText, ShieldCheck, Workflow, Sparkles, Globe2, Boxes } from 'lucide-react';

const features = [
  { icon: FileText,    title: 'Shipment workspace',          desc: 'One place for every export order — buyer, invoice, ports, incoterms, status.' },
  { icon: Workflow,    title: 'Status workflow',             desc: 'Track each shipment through Draft → Uploaded → Extracted → Reviewed → Generated → Completed.' },
  { icon: ShieldCheck, title: 'Compliance-ready',            desc: 'Built around EU buyer expectations: CBAM, REX, MID & origin proof, ready for upcoming releases.' },
  { icon: Sparkles,    title: 'AI document drafts (soon)',   desc: 'Auto-extract from PI, draft Commercial Invoice, Packing List, COO from a single source of truth.' },
  { icon: Globe2,      title: 'India → EU focused',          desc: 'Built for Indian MSME engineering & metal-part exporters selling to European buyers.' },
  { icon: Boxes,       title: 'Audit trail',                 desc: 'Every action logged. Defend yourself in a customs query, dispute, or due-diligence audit.' },
];

const plans = [
  { name: 'Free Trial', price: '₹0',     period: '7 days',  highlight: false, features: ['3 shipments', '10 document uploads', '1 user', 'Email support'] },
  { name: 'Basic',      price: '₹2,499', period: '/month',  highlight: false, features: ['10 shipments / month', '50 document uploads / month', '1 user', 'Email support'] },
  { name: 'Premium',    price: '₹6,999', period: '/month',  highlight: true,  features: ['50 shipments / month', '250 document uploads / month', '5 users', 'Priority support'] },
  { name: 'Consultant', price: 'Custom', period: '',        highlight: false, features: ['Multiple client companies', 'White-label option', 'Dedicated success manager'] },
];

const faqs = [
  { q: 'Who is ExportOps AI for?',                              a: 'Indian MSME exporters of engineering goods and metal parts who sell to EU buyers and need to manage shipment documentation, compliance, and export filings.' },
  { q: 'Do I need to upload documents in Phase 1?',             a: 'No. Phase 1 is the SaaS foundation — workspace, shipments, profile, status workflow. Document upload, AI extraction, and document generation are scheduled for the next release.' },
  { q: 'How are my company and shipment records secured?',      a: 'Every record is protected by Postgres Row Level Security. Users can only ever access their own data, enforced at the database layer — not just the app layer.' },
  { q: 'Will pricing change once AI features ship?',            a: 'Trial customers will keep their plan during the transition. Plan limits and features will be reconfirmed before any change.' },
  { q: 'Do you support multiple users per company?',            a: 'Premium will support up to 5 users in a later release. Phase 1 is single-user per company.' },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <LandingNavbar />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_rgba(15,23,42,0.06),transparent_60%)]" />
        <div className="container py-20 md:py-28 max-w-5xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-600">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Built for Indian MSME exporters · India → EU
          </div>
          <h1 className="mt-6 text-4xl md:text-6xl font-semibold tracking-tight leading-[1.05] text-slate-900">
            Export documentation,<br className="hidden md:block"/> finally under control.
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-slate-600 leading-relaxed">
            ExportOps AI is the operating system for export teams shipping engineering goods and metal parts from India to Europe. Manage shipments, review documents, and stay compliance-ready — all in one workspace.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <Button asChild size="lg" className="bg-slate-900 hover:bg-slate-800 h-11 px-6">
              <Link href="/signup">Start 7-day free trial</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-11 px-6 border-slate-300">
              <Link href="#product">See how it works</Link>
            </Button>
          </div>
          <p className="mt-4 text-xs text-slate-500">No credit card required · 3 shipments included · Cancel anytime</p>
        </div>
      </section>

      {/* Problem */}
      <section id="product" className="border-b border-slate-200 bg-slate-50/50">
        <div className="container py-20">
          <div className="grid md:grid-cols-2 gap-12 items-start">
            <div>
              <p className="text-xs uppercase tracking-widest text-slate-500 font-medium">The problem</p>
              <h2 className="mt-3 text-3xl md:text-4xl font-semibold tracking-tight text-slate-900">Export paperwork is still run on email, WhatsApp and Excel.</h2>
              <p className="mt-5 text-slate-600 leading-relaxed">
                Every shipment generates 8–12 documents — Proforma, Commercial Invoice, Packing List, COO, BL, EUR.1, CBAM declaration. They live in chat threads, scattered folders, and a forwarder&apos;s inbox. A single typo in HS code or buyer address can stall a container at port.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3">
              {[
                'Documents scattered across email, WhatsApp & Drive',
                'No single source of truth for a shipment',
                'Manual re-typing across PI → Invoice → Packing List',
                'No audit trail when a customs query arrives',
                'EU buyers asking for CBAM and origin proof — nowhere to file it',
              ].map((t) => (
                <div key={t} className="flex items-start gap-3 rounded-lg border border-slate-200 bg-white p-4">
                  <div className="mt-0.5 h-5 w-5 rounded-full bg-red-50 flex items-center justify-center text-red-600 text-xs">×</div>
                  <p className="text-sm text-slate-700">{t}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="border-b border-slate-200">
        <div className="container py-20">
          <div className="max-w-2xl">
            <p className="text-xs uppercase tracking-widest text-slate-500 font-medium">The product</p>
            <h2 className="mt-3 text-3xl md:text-4xl font-semibold tracking-tight text-slate-900">A serious workspace for export operations.</h2>
            <p className="mt-4 text-slate-600 leading-relaxed">Not another generic CRM. Built from first principles around how Indian exporters actually run shipments to EU buyers.</p>
          </div>
          <div className="mt-12 grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f) => (
              <Card key={f.title} className="border-slate-200 shadow-none">
                <CardContent className="p-6">
                  <div className="h-9 w-9 rounded-md bg-slate-900 text-white flex items-center justify-center"><f.icon className="h-4 w-4"/></div>
                  <h3 className="mt-4 font-semibold text-slate-900">{f.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{f.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="border-b border-slate-200 bg-slate-50/50">
        <div className="container py-20">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-xs uppercase tracking-widest text-slate-500 font-medium">Pricing</p>
            <h2 className="mt-3 text-3xl md:text-4xl font-semibold tracking-tight text-slate-900">Straightforward plans. No surprises.</h2>
            <p className="mt-4 text-slate-600">Start free. Upgrade when you ship more.</p>
          </div>
          <div className="mt-12 grid md:grid-cols-2 lg:grid-cols-4 gap-5">
            {plans.map((p) => (
              <Card key={p.name} className={`border ${p.highlight ? 'border-slate-900 ring-1 ring-slate-900' : 'border-slate-200'} shadow-none relative`}>
                {p.highlight && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-slate-900 text-white text-[10px] tracking-widest uppercase px-3 py-1">Recommended</div>
                )}
                <CardContent className="p-6">
                  <h3 className="font-semibold text-slate-900">{p.name}</h3>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-3xl font-semibold tracking-tight text-slate-900">{p.price}</span>
                    <span className="text-sm text-slate-500">{p.period}</span>
                  </div>
                  <ul className="mt-6 space-y-2.5">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm text-slate-700">
                        <Check className="h-4 w-4 mt-0.5 text-emerald-600 shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                  <Button asChild className={`mt-6 w-full ${p.highlight ? 'bg-slate-900 hover:bg-slate-800' : 'bg-white text-slate-900 border border-slate-300 hover:bg-slate-50'}`}>
                    <Link href="/signup">{p.name === 'Free Trial' ? 'Start free' : 'Get started'}</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-b border-slate-200">
        <div className="container py-20 max-w-3xl">
          <p className="text-xs uppercase tracking-widest text-slate-500 font-medium text-center">FAQ</p>
          <h2 className="mt-3 text-3xl md:text-4xl font-semibold tracking-tight text-slate-900 text-center">Questions, answered.</h2>
          <Accordion type="single" collapsible className="mt-10">
            {faqs.map((f, i) => (
              <AccordionItem key={i} value={`item-${i}`} className="border-slate-200">
                <AccordionTrigger className="text-left text-slate-900 hover:no-underline">{f.q}</AccordionTrigger>
                <AccordionContent className="text-slate-600 leading-relaxed">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* CTA */}
      <section className="border-b border-slate-200">
        <div className="container py-20">
          <div className="rounded-2xl bg-slate-900 text-white p-10 md:p-14">
            <h2 className="text-3xl md:text-4xl font-semibold tracking-tight">Run your next shipment in ExportOps AI.</h2>
            <p className="mt-3 text-slate-300 max-w-xl">7 days free. 3 shipments included. Cancel anytime.</p>
            <div className="mt-7 flex flex-col sm:flex-row gap-3">
              <Button asChild size="lg" className="bg-white text-slate-900 hover:bg-slate-100 h-11 px-6"><Link href="/signup">Start free trial</Link></Button>
              <Button asChild size="lg" variant="outline" className="h-11 px-6 border-slate-700 text-white hover:bg-slate-800 bg-transparent"><Link href="/login">Sign in</Link></Button>
            </div>
          </div>
        </div>
      </section>

      <footer className="py-10">
        <div className="container flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div>© {new Date().getFullYear()} ExportOps AI. Built for Indian exporters.</div>
          <div className="flex gap-5">
            <a href="#features" className="hover:text-slate-900">Features</a>
            <a href="#pricing" className="hover:text-slate-900">Pricing</a>
            <a href="#faq" className="hover:text-slate-900">FAQ</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
