'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { ArrowLeft, Copy, Printer, Download } from 'lucide-react';
import { AI_WARNING, DISCLAIMER, DOC_TYPE_LABELS } from '@/lib/exportops/generation/constants';
import { format } from 'date-fns';

export function GeneratedDocPreview({ document: doc, shipmentId }) {
  const safeName = (doc.title || doc.document_type || 'document')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');

  const audit = (action) => {
    fetch('/api/generation/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action,
        shipment_id: shipmentId,
        document_id: doc.id,
        document_type: doc.document_type,
      }),
    }).catch(() => {});
  };

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(doc.content || '');
      toast.success('Copied to clipboard');
      audit('document_copied');
    } catch {
      toast.error('Copy not available in this browser');
    }
  };

  const onPrint = () => {
    audit('document_printed');
    // Direct print of the current page. Print CSS hides the chrome.
    window.print();
  };

  const onDownload = () => {
    try {
      const blob = new Blob([doc.content || ''], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = window.document.createElement('a');
      a.href = url;
      a.download = `${safeName}.txt`;
      window.document.body.appendChild(a);
      a.click();
      window.document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success('Download started');
      audit('document_downloaded');
    } catch (e) {
      toast.error('Download not available in this browser');
    }
  };

  return (
    <div className="space-y-4 print-area">
      {/* Action bar — hidden on print */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 print:hidden">
        <Link
          href={`/shipments/${shipmentId}`}
          className="inline-flex items-center text-sm text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4 mr-1" /> Back to Generated Docs
        </Link>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={onCopy} className="border-slate-300">
            <Copy className="h-4 w-4 mr-1.5" /> Copy text
          </Button>
          <Button size="sm" variant="outline" onClick={onDownload} className="border-slate-300">
            <Download className="h-4 w-4 mr-1.5" /> Download .txt
          </Button>
          <Button size="sm" onClick={onPrint} className="bg-slate-900 hover:bg-slate-800">
            <Printer className="h-4 w-4 mr-1.5" /> Print
          </Button>
        </div>
      </div>

      {/* Document — visible in both screen and print */}
      <article className="bg-white rounded-lg border border-slate-200 print:border-0 print:rounded-none shadow-none">
        <div className="px-8 py-8 print:px-0 print:py-0">
          {/* Mandatory compliance warning */}
          <div className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 print:border-amber-400">
            <div className="font-semibold">{AI_WARNING}</div>
            <div className="text-amber-800">{DISCLAIMER}</div>
          </div>

          <h1 className="mt-6 text-2xl font-semibold tracking-tight text-slate-900">
            {doc.title}
          </h1>
          <div className="mt-1 text-xs text-slate-500 print:hidden">
            {DOC_TYPE_LABELS[doc.document_type] || doc.document_type}
            {doc.updated_at && (
              <>
                <span className="mx-1.5">·</span>
                Updated {format(new Date(doc.updated_at), 'd MMM yyyy, HH:mm')}
              </>
            )}
            {doc.source_data_type && (
              <>
                <span className="mx-1.5">·</span>
                Source: {doc.source_data_type}
              </>
            )}
          </div>

          <hr className="my-6 border-slate-200" />

          {/* Document body — plain text, formatted for both screen + print */}
          <pre className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-800 font-sans">
{doc.content}
          </pre>
        </div>
      </article>
    </div>
  );
}
