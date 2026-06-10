'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import {
  STORAGE_BUCKET,
  DOCUMENT_TYPES,
  MAX_FILE_SIZE_BYTES,
  MAX_FILE_SIZE_LABEL,
  ALLOWED_EXTENSIONS,
  isAllowedFile,
  sanitizeFilename,
  slugifyDocType,
  formatFileSize,
} from '@/lib/exportops/document-constants';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import {
  Upload,
  Loader2,
  Trash2,
  ExternalLink,
  FileText,
  ImageIcon,
  FileSpreadsheet,
  File as FileIcon,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { format } from 'date-fns';

function fileIconFor(mime) {
  if (!mime) return FileIcon;
  if (mime.startsWith('image/')) return ImageIcon;
  if (mime === 'application/pdf') return FileText;
  if (mime === 'text/csv' || mime === 'application/vnd.ms-excel') return FileSpreadsheet;
  if (mime.startsWith('text/')) return FileText;
  return FileIcon;
}

export function DocumentsTab({
  userId,
  shipment,
  subscription,
  initialDocuments = [],
}) {
  const router = useRouter();
  const [docs, setDocs] = useState(initialDocuments);
  const [docType, setDocType] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const [, startTransition] = useTransition();

  const quota = subscription?.documents_quota ?? 0;
  const used = subscription?.documents_used ?? 0;
  const remaining = Math.max(0, quota - used);
  const limitReached = quota > 0 && remaining <= 0;

  const resetForm = () => {
    setFile(null);
    setDocType('');
    setProgress(0);
    setError(null);
  };

  const onPickFile = (e) => {
    const f = e.target.files?.[0] || null;
    setError(null);
    if (!f) {
      setFile(null);
      return;
    }
    if (!isAllowedFile(f)) {
      setError(`File type not allowed. Accepted: ${ALLOWED_EXTENSIONS.join(', ').toUpperCase()}.`);
      setFile(null);
      e.target.value = '';
      return;
    }
    if (f.size > MAX_FILE_SIZE_BYTES) {
      setError(`File too large. Maximum size is ${MAX_FILE_SIZE_LABEL}.`);
      setFile(null);
      e.target.value = '';
      return;
    }
    setFile(f);
  };

  const onUpload = async () => {
    setError(null);
    if (!docType) {
      setError('Pick a document type before uploading.');
      return;
    }
    if (!file) {
      setError('Select a file to upload.');
      return;
    }
    if (!shipment?.company_id) {
      setError('Complete your company profile before uploading documents.');
      return;
    }
    if (limitReached) {
      setError(`Document upload limit reached (${used}/${quota}). Upgrade your plan to upload more.`);
      return;
    }

    setUploading(true);
    setProgress(15);

    const safeName = sanitizeFilename(file.name);
    const path = `${userId}/${shipment.company_id}/${shipment.id}/${slugifyDocType(docType)}/${Date.now()}-${safeName}`;

    try {
      const supabase = createSupabaseBrowserClient();

      // 1. Upload to Storage directly from browser (uses session + storage RLS).
      const { error: upErr } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(path, file, {
          contentType: file.type || 'application/octet-stream',
          upsert: false,
          cacheControl: '3600',
        });
      setProgress(65);

      if (upErr) {
        const msg = upErr.message || 'Unknown storage error';
        // Friendlier guidance for common failures
        let friendly = msg;
        if (/Bucket not found/i.test(msg)) {
          friendly =
            'Storage bucket "exportops-documents" is missing. Run /app/supabase/phase2-documents.sql in Supabase.';
        } else if (/row.?level security|policy/i.test(msg)) {
          friendly =
            'Storage permission error. Re-run /app/supabase/phase2-documents.sql to install storage policies.';
        } else if (/exceeded the maximum|too large/i.test(msg)) {
          friendly = `File too large. Maximum size is ${MAX_FILE_SIZE_LABEL}.`;
        }
        setError(`Upload failed: ${friendly}`);
        toast.error(`Upload failed: ${friendly}`);
        return;
      }

      // 2. Persist metadata via API.
      const res = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shipment_id: shipment.id,
          document_type: docType,
          original_filename: file.name,
          storage_path: path,
          mime_type: file.type || null,
          file_size: file.size,
        }),
      });
      setProgress(95);
      const json = await res.json().catch(() => ({}));

      if (!res.ok || json.error) {
        // Roll back the storage upload so we don't leave orphan files.
        await supabase.storage.from(STORAGE_BUCKET).remove([path]).catch(() => {});
        const msg = json.error || `Save failed (${res.status})`;
        setError(msg);
        toast.error(msg);
        return;
      }

      setProgress(100);
      setDocs((prev) => [json.document, ...prev]);
      toast.success('Document uploaded');
      resetForm();
      startTransition(() => router.refresh());
    } catch (e) {
      const msg = e?.message || 'Upload failed';
      setError(msg);
      toast.error(msg);
    } finally {
      setUploading(false);
      setTimeout(() => setProgress(0), 600);
    }
  };

  const onView = async (id) => {
    try {
      const res = await fetch(`/api/documents/${id}/signed-url`);
      const json = await res.json();
      if (!res.ok || !json.url) {
        toast.error(json.error || 'Could not generate view link');
        return;
      }
      window.open(json.url, '_blank', 'noopener,noreferrer');
    } catch (e) {
      toast.error('Could not generate view link');
    }
  };

  const onDelete = async (id, name) => {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    try {
      const res = await fetch(`/api/documents/${id}`, { method: 'DELETE' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = json.error || `Delete failed (${res.status})`;
        if (json.storage_already_deleted) {
          toast.warning(`File removed but database delete failed: ${msg}`);
        } else {
          toast.error(msg);
        }
        return;
      }
      setDocs((prev) => prev.filter((d) => d.id !== id));
      toast.success('Document deleted');
      startTransition(() => router.refresh());
    } catch (e) {
      toast.error('Could not delete document');
    }
  };

  return (
    <div className="space-y-4">
      {/* Upload card */}
      <Card className="border-slate-200 shadow-none">
        <CardHeader className="pb-3">
          <CardTitle className="text-base text-slate-900">Upload document</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {limitReached && (
            <div className="flex items-start gap-3 rounded-md border border-red-200 bg-red-50 px-3 py-2">
              <AlertTriangle className="h-4 w-4 mt-0.5 text-red-600 shrink-0" />
              <div className="text-sm text-red-900">
                Document upload limit reached ({used}/{quota}). Upgrade your plan to upload more documents.
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Document type</Label>
              <Select value={docType} onValueChange={setDocType} disabled={uploading}>
                <SelectTrigger><SelectValue placeholder="Select a type" /></SelectTrigger>
                <SelectContent>
                  {DOCUMENT_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="file">File</Label>
              <Input
                id="file"
                type="file"
                accept={ALLOWED_EXTENSIONS.map((e) => '.' + e).join(',')}
                onChange={onPickFile}
                disabled={uploading}
                className="file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-sm file:font-medium hover:file:bg-slate-200"
              />
              <div className="text-xs text-slate-500">
                Accepted: {ALLOWED_EXTENSIONS.join(', ').toUpperCase()} · Max {MAX_FILE_SIZE_LABEL}
              </div>
            </div>
          </div>

          {file && (
            <div className="flex items-center gap-3 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
              <FileIcon className="h-4 w-4 text-slate-500" />
              <span className="truncate">{file.name}</span>
              <span className="text-slate-500 ml-auto">{formatFileSize(file.size)}</span>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900">
              <AlertTriangle className="h-4 w-4 mt-0.5 text-red-600 shrink-0" />
              <span className="break-words">{error}</span>
            </div>
          )}

          {uploading && (
            <div className="space-y-2">
              <Progress value={progress} className="h-1.5" />
              <div className="text-xs text-slate-500">Uploading… {progress}%</div>
            </div>
          )}

          {!uploading && progress === 100 && (
            <div className="flex items-center gap-2 text-sm text-emerald-700">
              <CheckCircle2 className="h-4 w-4" /> Uploaded successfully
            </div>
          )}

          <div className="flex items-center justify-between gap-3">
            <div className="text-xs text-slate-500">
              Plan usage: <span className="font-medium text-slate-700">{used}</span> / {quota} documents
            </div>
            <Button
              onClick={onUpload}
              disabled={uploading || !file || !docType || limitReached}
              className="bg-slate-900 hover:bg-slate-800"
            >
              {uploading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Upload className="h-4 w-4 mr-2" />}
              Upload
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Documents list */}
      <Card className="border-slate-200 shadow-none">
        <CardHeader className="pb-3">
          <CardTitle className="text-base text-slate-900">
            Uploaded documents <span className="text-slate-400 font-normal">· {docs.length}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {docs.length === 0 ? (
            <div className="px-6 py-10 text-center">
              <div className="mx-auto h-10 w-10 rounded-md bg-slate-100 flex items-center justify-center text-slate-500">
                <FileIcon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900">No documents yet</h3>
              <p className="mt-1 text-sm text-slate-600 max-w-md mx-auto">
                Upload your Purchase Order, Commercial Invoice, Packing List and supporting documents to start this shipment.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-200">
                  <tr className="text-xs uppercase tracking-wider text-slate-500">
                    <th className="text-left font-medium px-5 py-3">Document</th>
                    <th className="text-left font-medium py-3 pr-4">Type</th>
                    <th className="text-left font-medium py-3 pr-4">Size</th>
                    <th className="text-left font-medium py-3 pr-4">Uploaded</th>
                    <th className="text-left font-medium py-3 pr-4">Status</th>
                    <th className="py-3 pr-5"></th>
                  </tr>
                </thead>
                <tbody>
                  {docs.map((d) => {
                    const Icon = fileIconFor(d.mime_type);
                    return (
                      <tr key={d.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Icon className="h-4 w-4 text-slate-500 shrink-0" />
                            <span className="font-medium text-slate-900 truncate">{d.original_filename}</span>
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5 uppercase tracking-wider">{(d.mime_type || '').split('/')[1] || '—'}</div>
                        </td>
                        <td className="py-3 pr-4 text-slate-700">{d.document_type}</td>
                        <td className="py-3 pr-4 text-slate-700">{formatFileSize(d.file_size)}</td>
                        <td className="py-3 pr-4 text-slate-700">{d.uploaded_at ? format(new Date(d.uploaded_at), 'd MMM yyyy, HH:mm') : '—'}</td>
                        <td className="py-3 pr-4">
                          <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            {d.upload_status || 'uploaded'}
                          </span>
                        </td>
                        <td className="py-3 pr-5 text-right whitespace-nowrap">
                          <Button size="sm" variant="ghost" onClick={() => onView(d.id)} className="text-slate-600 hover:text-slate-900">
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => onDelete(d.id, d.original_filename)} className="text-slate-600 hover:text-red-600">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
