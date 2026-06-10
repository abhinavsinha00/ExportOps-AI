import { isEuCountry, CBAM_NOTE } from './constants';

function isBlank(v) {
  return v == null || String(v).trim() === '';
}

const CRITICAL_ROOT = [
  ['seller_name',         'Seller name'],
  ['iec_number',          'IEC number'],
  ['buyer_name',          'Buyer name'],
  ['buyer_country',       'Buyer country'],
  ['invoice_number',      'Invoice number'],
  ['invoice_date',        'Invoice date'],
  ['incoterms',           'Incoterms'],
  ['currency',            'Currency'],
  ['country_of_origin',   'Country of origin'],
  ['package_count',       'Package count'],
  ['total_gross_weight_kg', 'Total gross weight (kg)'],
  ['total_net_weight_kg',   'Total net weight (kg)'],
];

const CRITICAL_ITEM = [
  ['product_name', 'Product name'],
  ['quantity',     'Quantity'],
  ['unit_price',   'Unit price'],
  ['hs_code',      'HS code'],
];

/**
 * Build a deterministic checklist + readiness score from reviewed_json (or extraction_json).
 *
 * Readiness logic:
 *   start 100
 *   -10 per missing critical field
 *   -5 per risk field
 *   clamped 0..100
 */
export function buildChecklist(data, { shipment, sourceLabel } = {}) {
  data = data || {};
  const items = Array.isArray(data.items) ? data.items : [];

  const critical_fields = [];
  const missing_fields = [];
  const completed_fields = [];

  // Root-level critical fields
  for (const [key, label] of CRITICAL_ROOT) {
    const present = !isBlank(data[key]);
    critical_fields.push({ key, label, level: 'root', present, value: data[key] || '' });
    if (present) completed_fields.push(label);
    else missing_fields.push(label);
  }

  // At least one item
  if (items.length === 0) {
    critical_fields.push({
      key: 'items', label: 'At least one product item', level: 'items', present: false, value: '',
    });
    missing_fields.push('At least one product item');
  } else {
    critical_fields.push({
      key: 'items', label: 'At least one product item', level: 'items', present: true, value: `${items.length} item(s)`,
    });
    completed_fields.push(`Items: ${items.length}`);
  }

  // Per-item critical fields
  items.forEach((it, idx) => {
    const i = idx + 1;
    for (const [k, label] of CRITICAL_ITEM) {
      const present = !isBlank(it?.[k]);
      critical_fields.push({
        key: `items.${idx}.${k}`,
        label: `Item ${i}: ${label}`,
        level: 'item',
        present,
        value: it?.[k] || '',
      });
      if (present) completed_fields.push(`Item ${i}: ${label}`);
      else missing_fields.push(`Item ${i}: ${label}`);
    }

    if (isBlank(it?.gross_weight_kg)) missing_fields.push(`Item ${i}: gross weight`);
    else completed_fields.push(`Item ${i}: gross weight`);
    if (isBlank(it?.net_weight_kg)) missing_fields.push(`Item ${i}: net weight`);
    else completed_fields.push(`Item ${i}: net weight`);
  });

  // Risk fields — always present, must be human-verified
  const risk_fields = [];
  items.forEach((it, idx) => {
    risk_fields.push(`Item ${idx + 1}: HS code requires human verification`);
  });
  if (items.length === 0) {
    risk_fields.push('HS codes require human verification');
  }
  risk_fields.push(CBAM_NOTE);
  risk_fields.push('Gross / net weights must be verified from the packing list');
  risk_fields.push('Package count must be verified from physical packing');

  // Human-review fields explicitly tracked
  const human_review_fields = [
    ...items.map((_, idx) => `Item ${idx + 1}: HS code`),
    'CBAM applicability',
    'Gross / net weights',
    'Package count',
    'Buyer details',
  ];

  // Readiness score
  const missingCount = missing_fields.length;
  const riskCount = risk_fields.length;
  let score = 100 - missingCount * 10 - riskCount * 5;
  if (score < 0) score = 0;
  if (score > 100) score = 100;

  // Next actions
  const next_actions = [];
  next_actions.push('Review HS codes for every product item before customs filing.');
  next_actions.push('Verify gross and net weights against the actual packing list.');
  next_actions.push('Verify the package count against the physical packing.');
  next_actions.push('Confirm buyer name, address and country.');
  if (isEuCountry(data.buyer_country)) {
    next_actions.push('Buyer is in the EU — confirm CBAM applicability with a qualified expert.');
  } else {
    next_actions.push('Confirm CBAM applicability for the destination country.');
  }
  next_actions.push('Prepare final documents only after human approval of all drafts.');

  return {
    source: sourceLabel || 'reviewed_fields',
    shipment_id: shipment?.id || null,
    critical_fields,
    completed_fields,
    missing_fields,
    risk_fields,
    human_review_fields,
    readiness_score: score,
    next_actions,
  };
}
