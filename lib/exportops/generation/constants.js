export const AI_WARNING =
  'AI-generated draft. Must be reviewed by a human before use.';
export const DISCLAIMER =
  'ExportOps AI does not provide final legal, customs, tax, CBAM, or regulatory advice.';
export const CBAM_NOTE =
  'CBAM applicability and emissions reporting must be reviewed by a qualified expert.';
export const UNREVIEWED_WARNING =
  'Using unreviewed extraction data. Review is recommended before using these drafts.';

export const DOC_TYPES = {
  COMMERCIAL_INVOICE: 'commercial_invoice',
  PACKING_LIST: 'packing_list',
  BUYER_EMAIL: 'buyer_email',
  CBAM_READINESS: 'cbam_readiness',
  INTERNAL_SUMMARY: 'internal_summary',
};

export const DOC_TYPE_LABELS = {
  commercial_invoice: 'Commercial Invoice',
  packing_list: 'Packing List',
  buyer_email: 'Buyer Email',
  cbam_readiness: 'CBAM Readiness Worksheet',
  internal_summary: 'Internal Shipment Summary',
};

export const DOC_TYPE_ORDER = [
  'commercial_invoice',
  'packing_list',
  'buyer_email',
  'cbam_readiness',
  'internal_summary',
];

export const EU_COUNTRIES = [
  'austria','belgium','bulgaria','croatia','cyprus','czechia','czech republic',
  'denmark','estonia','finland','france','germany','greece','hungary','ireland',
  'italy','latvia','lithuania','luxembourg','malta','netherlands','poland',
  'portugal','romania','slovakia','slovenia','spain','sweden',
];

export function isEuCountry(country) {
  if (!country) return false;
  return EU_COUNTRIES.includes(String(country).trim().toLowerCase());
}
