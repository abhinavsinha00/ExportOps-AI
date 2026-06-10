export const STORAGE_BUCKET = 'exportops-documents';

export const DOCUMENT_TYPES = [
  'Purchase Order',
  'Commercial Invoice',
  'Packing List',
  'Buyer Email Screenshot/PDF',
  'Product Catalogue',
  'Material Declaration',
  'Energy/Electricity Data',
  'Other Supporting Document',
];

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_FILE_SIZE_LABEL = '10 MB';

// Accepted MIME types and extensions.
export const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'text/plain',
  'text/csv',
  'application/vnd.ms-excel', // some browsers send this for .csv
];

export const ALLOWED_EXTENSIONS = ['pdf', 'png', 'jpg', 'jpeg', 'txt', 'csv'];

export function isAllowedFile(file) {
  if (!file) return false;
  const ext = (file.name?.split('.').pop() || '').toLowerCase();
  if (ALLOWED_EXTENSIONS.includes(ext)) return true;
  if (file.type && ALLOWED_MIME_TYPES.includes(file.type)) return true;
  return false;
}

export function getExtension(filename) {
  if (!filename) return '';
  const parts = filename.split('.');
  return parts.length > 1 ? parts.pop().toLowerCase() : '';
}

// Lowercase, replace spaces and unsafe chars; preserve extension.
export function sanitizeFilename(name) {
  if (!name) return 'file';
  const dot = name.lastIndexOf('.');
  const base = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
  const safeBase = base
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'file';
  return ext ? `${safeBase}.${ext}` : safeBase;
}

export function slugifyDocType(t) {
  return (t || 'other')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function formatFileSize(bytes) {
  if (bytes == null) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
