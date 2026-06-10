import {
  AI_WARNING,
  DISCLAIMER,
  CBAM_NOTE,
  isEuCountry,
} from './constants';

function num(v) {
  if (v === '' || v == null) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}
function fmtMoney(v, currency) {
  const n = num(v);
  if (n == null) return '';
  const c = currency || '';
  return `${c ? c + ' ' : ''}${n.toFixed(2)}`;
}
function sumItems(items, key) {
  return (items || []).reduce((acc, it) => {
    const v = num(it?.[key]);
    return v == null ? acc : acc + v;
  }, 0);
}
function sellerAddrLine(seller) {
  return seller?.address ? seller.address : '';
}
function sectionDivider() {
  return '----------------------------------------------------------------------\n';
}

function buildSeller(data) {
  return {
    name: data.seller_name || '',
    address: data.seller_address || '',
    iec: data.iec_number || '',
    gstin: data.gstin || '',
  };
}
function buildBuyer(data) {
  return {
    name: data.buyer_name || '',
    address: data.buyer_address || '',
    country: data.buyer_country || '',
  };
}

// ----------------------------------------------------------------------------
// 1. Commercial Invoice
// ----------------------------------------------------------------------------
export function generateCommercialInvoice(data) {
  const seller = buildSeller(data);
  const buyer = buildBuyer(data);
  const items = Array.isArray(data.items) ? data.items : [];
  const total = sumItems(items, 'total_price');
  const currency = data.currency || '';

  const content_json = {
    warning: AI_WARNING,
    disclaimer: DISCLAIMER,
    title: 'COMMERCIAL INVOICE (DRAFT)',
    seller,
    buyer,
    invoice: {
      number: data.invoice_number || '',
      date: data.invoice_date || '',
      currency,
      incoterms: data.incoterms || '',
    },
    shipment: {
      shipment_date: data.shipment_date || '',
      port_of_loading: data.port_of_loading || '',
      port_of_discharge: data.port_of_discharge || '',
      country_of_origin: data.country_of_origin || '',
    },
    items: items.map((it) => ({
      product_name: it.product_name || '',
      product_description: it.product_description || '',
      hs_code: it.hs_code || '',
      quantity: it.quantity || '',
      unit: it.unit || '',
      unit_price: it.unit_price || '',
      total_price: it.total_price || '',
      material: it.material || '',
    })),
    totals: {
      invoice_value: total > 0 ? fmtMoney(total, currency) : '',
      currency,
    },
    review_notes: [
      'Verify HS code for each item before customs filing.',
      'Verify product value, quantity and currency totals.',
      'Verify buyer name, address and country.',
      'Verify customs/compliance requirements for the destination country.',
    ],
  };

  const lines = [];
  lines.push(`!! ${AI_WARNING}`);
  lines.push(DISCLAIMER);
  lines.push('');
  lines.push('COMMERCIAL INVOICE (DRAFT)');
  lines.push(sectionDivider());
  lines.push('SELLER');
  lines.push(`  ${seller.name}`);
  if (seller.address) lines.push(`  ${seller.address}`);
  if (seller.iec) lines.push(`  IEC: ${seller.iec}`);
  if (seller.gstin) lines.push(`  GSTIN: ${seller.gstin}`);
  lines.push('');
  lines.push('BUYER');
  lines.push(`  ${buyer.name}`);
  if (buyer.address) lines.push(`  ${buyer.address}`);
  if (buyer.country) lines.push(`  ${buyer.country}`);
  lines.push('');
  lines.push('INVOICE');
  lines.push(`  No.: ${content_json.invoice.number || '—'}`);
  lines.push(`  Date: ${content_json.invoice.date || '—'}`);
  lines.push(`  Currency: ${currency || '—'}`);
  lines.push(`  Incoterms: ${content_json.invoice.incoterms || '—'}`);
  lines.push('');
  lines.push('SHIPMENT');
  lines.push(`  Date: ${content_json.shipment.shipment_date || '—'}`);
  lines.push(`  Port of loading: ${content_json.shipment.port_of_loading || '—'}`);
  lines.push(`  Port of discharge: ${content_json.shipment.port_of_discharge || '—'}`);
  lines.push(`  Country of origin: ${content_json.shipment.country_of_origin || '—'}`);
  lines.push('');
  lines.push('ITEMS');
  lines.push('  # | Product | HS | Qty | Unit | Unit price | Total | Material');
  items.forEach((it, i) => {
    lines.push(
      `  ${i + 1} | ${it.product_name || '—'} | ${it.hs_code || '—'} | ${it.quantity || '—'} | ${it.unit || '—'} | ${it.unit_price || '—'} | ${it.total_price || '—'} | ${it.material || '—'}`
    );
  });
  lines.push('');
  lines.push(`TOTAL INVOICE VALUE: ${content_json.totals.invoice_value || '—'}`);
  lines.push('');
  lines.push('HUMAN REVIEW NOTES');
  content_json.review_notes.forEach((n) => lines.push(`  - ${n}`));

  return {
    title: `Commercial Invoice — ${data.invoice_number || '(no invoice no.)'}`,
    content: lines.join('\n'),
    content_json,
  };
}

// ----------------------------------------------------------------------------
// 2. Packing List
// ----------------------------------------------------------------------------
export function generatePackingList(data) {
  const seller = buildSeller(data);
  const buyer = buildBuyer(data);
  const items = Array.isArray(data.items) ? data.items : [];
  const totals = {
    package_count: data.package_count || '',
    total_gross_weight_kg: data.total_gross_weight_kg || sumItems(items, 'gross_weight_kg').toFixed(2),
    total_net_weight_kg: data.total_net_weight_kg || sumItems(items, 'net_weight_kg').toFixed(2),
  };

  const content_json = {
    warning: AI_WARNING,
    disclaimer: DISCLAIMER,
    title: 'PACKING LIST (DRAFT)',
    seller,
    buyer,
    invoice_ref: data.invoice_number || '',
    shipment_date: data.shipment_date || '',
    totals,
    items: items.map((it) => ({
      product_name: it.product_name || '',
      quantity: it.quantity || '',
      unit: it.unit || '',
      gross_weight_kg: it.gross_weight_kg || '',
      net_weight_kg: it.net_weight_kg || '',
      material: it.material || '',
    })),
    review_notes: [
      'Verify package count against actual cartons / pallets.',
      'Verify gross and net weights against the actual packing list.',
      'Verify dimensions, marks and numbers from the actual packing list.',
    ],
  };

  const lines = [];
  lines.push(`!! ${AI_WARNING}`);
  lines.push(DISCLAIMER);
  lines.push('');
  lines.push('PACKING LIST (DRAFT)');
  lines.push(sectionDivider());
  lines.push(`Seller: ${seller.name}`);
  if (sellerAddrLine(seller)) lines.push(`        ${sellerAddrLine(seller)}`);
  lines.push(`Buyer:  ${buyer.name}${buyer.country ? ', ' + buyer.country : ''}`);
  lines.push(`Invoice ref: ${content_json.invoice_ref || '—'}`);
  lines.push(`Shipment date: ${content_json.shipment_date || '—'}`);
  lines.push('');
  lines.push('PACKAGE TOTALS');
  lines.push(`  Package count: ${totals.package_count || '—'}`);
  lines.push(`  Total gross weight (kg): ${totals.total_gross_weight_kg || '—'}`);
  lines.push(`  Total net weight (kg):   ${totals.total_net_weight_kg || '—'}`);
  lines.push('');
  lines.push('ITEMS');
  lines.push('  # | Product | Qty | Unit | Gross kg | Net kg | Material');
  items.forEach((it, i) => {
    lines.push(
      `  ${i + 1} | ${it.product_name || '—'} | ${it.quantity || '—'} | ${it.unit || '—'} | ${it.gross_weight_kg || '—'} | ${it.net_weight_kg || '—'} | ${it.material || '—'}`
    );
  });
  lines.push('');
  lines.push('HUMAN REVIEW NOTES');
  content_json.review_notes.forEach((n) => lines.push(`  - ${n}`));

  return {
    title: `Packing List — ${data.invoice_number || '(no invoice no.)'}`,
    content: lines.join('\n'),
    content_json,
  };
}

// ----------------------------------------------------------------------------
// 3. Buyer Email
// ----------------------------------------------------------------------------
export function generateBuyerEmail(data) {
  const seller = buildSeller(data);
  const buyer = buildBuyer(data);
  const invoiceNo = data.invoice_number || '(invoice number pending)';
  const greetingName = buyer.name ? `Dear ${buyer.name},` : 'Dear Sir/Madam,';

  const summaryLines = [];
  summaryLines.push(`Invoice no.: ${invoiceNo}`);
  if (data.invoice_date) summaryLines.push(`Invoice date: ${data.invoice_date}`);
  if (data.incoterms) summaryLines.push(`Incoterms: ${data.incoterms}`);
  if (data.currency) summaryLines.push(`Currency: ${data.currency}`);
  if (data.port_of_loading) summaryLines.push(`Port of loading: ${data.port_of_loading}`);
  if (data.port_of_discharge) summaryLines.push(`Port of discharge: ${data.port_of_discharge}`);
  if (data.shipment_date) summaryLines.push(`Shipment date: ${data.shipment_date}`);

  const body = [
    greetingName,
    '',
    `Please find attached the draft shipping documents for invoice ${invoiceNo}.`,
    '',
    'Shipment summary:',
    ...summaryLines.map((l) => `  • ${l}`),
    '',
    'Attached drafts:',
    '  • Commercial Invoice (draft)',
    '  • Packing List (draft)',
    '',
    'Kindly review and confirm if any correction or additional information is required from our side before final dispatch.',
    '',
    'Looking forward to your confirmation.',
    '',
    'Best regards,',
    seller.name || '(Your company name)',
    ...(seller.address ? [seller.address] : []),
    ...(seller.iec ? [`IEC: ${seller.iec}`] : []),
  ].join('\n');

  const subject = `Shipment documents for Invoice ${invoiceNo}`;

  const content_json = {
    warning: AI_WARNING,
    disclaimer: DISCLAIMER,
    to_name: buyer.name,
    from_name: seller.name,
    subject,
    body,
  };

  const content = [
    `!! ${AI_WARNING}`,
    DISCLAIMER,
    '',
    `Subject: ${subject}`,
    '',
    body,
  ].join('\n');

  return {
    title: subject,
    content,
    content_json,
  };
}

// ----------------------------------------------------------------------------
// 4. CBAM Readiness Worksheet
// ----------------------------------------------------------------------------
export function generateCbamReadiness(data) {
  const items = Array.isArray(data.items) ? data.items : [];
  const eu = isEuCountry(data.buyer_country);

  const products = items.map((it) => ({
    product_name: it.product_name || '',
    hs_code: it.hs_code || '',
    material: it.material || '',
  }));

  const data_required = [
    'Product material composition (each item)',
    'Raw material supplier names + country of origin',
    'Energy / electricity consumption used in production (kWh)',
    'Production process description (route, fuels used)',
    'Embedded direct + indirect emissions estimate (tCO₂e per tonne of product)',
    'EU importer / buyer reporting requirement template (CBAM declaration form)',
  ];

  const missing_carbon_data = [
    'Embedded direct emissions per product (tCO₂e/t)',
    'Embedded indirect emissions per product (tCO₂e/t)',
    'Electricity consumption per product / per tonne',
    'Production route (e.g. BF-BOF / EAF for steel)',
    'Raw material supplier emissions or default values',
  ];

  const review_notes = [
    CBAM_NOTE,
    'CBAM transitional reporting applies if any item falls under CBAM-covered HS codes shipped to EU.',
    'Use EU default values only as an interim. Switch to actual embedded emissions before the definitive period.',
  ];

  const content_json = {
    warning: AI_WARNING,
    disclaimer: DISCLAIMER,
    cbam_note: CBAM_NOTE,
    title: 'CBAM READINESS WORKSHEET (DRAFT)',
    buyer_country: data.buyer_country || '',
    country_of_origin: data.country_of_origin || '',
    buyer_is_in_eu: eu,
    products,
    data_required,
    missing_carbon_data,
    review_notes,
    expert_review_required: true,
  };

  const lines = [];
  lines.push(`!! ${AI_WARNING}`);
  lines.push(DISCLAIMER);
  lines.push(CBAM_NOTE);
  lines.push('');
  lines.push('CBAM READINESS WORKSHEET (DRAFT)');
  lines.push(sectionDivider());
  lines.push(`Buyer country: ${data.buyer_country || '—'}`);
  lines.push(`Country of origin: ${data.country_of_origin || '—'}`);
  lines.push(`Buyer in EU: ${eu ? 'YES' : 'NO'}`);
  lines.push('');
  lines.push('PRODUCTS');
  lines.push('  # | Product | HS code | Material');
  products.forEach((p, i) => {
    lines.push(`  ${i + 1} | ${p.product_name || '—'} | ${p.hs_code || '—'} | ${p.material || '—'}`);
  });
  lines.push('');
  lines.push('DATA REQUIRED');
  data_required.forEach((d) => lines.push(`  - ${d}`));
  lines.push('');
  lines.push('MISSING CARBON DATA');
  missing_carbon_data.forEach((m) => lines.push(`  - ${m}`));
  lines.push('');
  lines.push('REVIEW NOTES');
  review_notes.forEach((n) => lines.push(`  - ${n}`));

  return {
    title: `CBAM Readiness — ${data.buyer_country || '(buyer country pending)'}`,
    content: lines.join('\n'),
    content_json,
  };
}

// ----------------------------------------------------------------------------
// 5. Internal Shipment Summary
// ----------------------------------------------------------------------------
export function generateInternalSummary(data, { shipment, checklist }) {
  const items = Array.isArray(data.items) ? data.items : [];
  const productSummary = items
    .map((it) =>
      [
        it.product_name,
        it.hs_code ? `HS ${it.hs_code}` : null,
        it.quantity ? `${it.quantity}${it.unit ? ' ' + it.unit : ''}` : null,
      ]
        .filter(Boolean)
        .join(' · ')
    )
    .filter(Boolean);

  const next_actions = checklist?.next_actions || [];

  const content_json = {
    warning: AI_WARNING,
    disclaimer: DISCLAIMER,
    title: 'INTERNAL SHIPMENT SUMMARY',
    shipment_name: shipment?.shipment_name || '',
    shipment_status: shipment?.status || '',
    buyer: data.buyer_name || '',
    buyer_country: data.buyer_country || '',
    invoice_number: data.invoice_number || '',
    product_summary: productSummary,
    missing_fields: checklist?.missing_fields || [],
    risk_fields: checklist?.risk_fields || [],
    readiness_score: checklist?.readiness_score ?? null,
    next_actions,
  };

  const lines = [];
  lines.push(`!! ${AI_WARNING}`);
  lines.push(DISCLAIMER);
  lines.push('');
  lines.push('INTERNAL SHIPMENT SUMMARY');
  lines.push(sectionDivider());
  lines.push(`Shipment: ${content_json.shipment_name}`);
  lines.push(`Status:   ${content_json.shipment_status}`);
  lines.push(`Buyer:    ${content_json.buyer}${content_json.buyer_country ? ' (' + content_json.buyer_country + ')' : ''}`);
  lines.push(`Invoice:  ${content_json.invoice_number || '—'}`);
  lines.push(`Readiness score: ${content_json.readiness_score ?? '—'} / 100`);
  lines.push('');
  lines.push('PRODUCT SUMMARY');
  if (productSummary.length === 0) lines.push('  — no items yet');
  productSummary.forEach((p) => lines.push(`  - ${p}`));
  lines.push('');
  lines.push('MISSING FIELDS');
  if ((content_json.missing_fields || []).length === 0) lines.push('  — none');
  (content_json.missing_fields || []).forEach((m) => lines.push(`  - ${m}`));
  lines.push('');
  lines.push('RISK FIELDS (require human verification)');
  if ((content_json.risk_fields || []).length === 0) lines.push('  — none');
  (content_json.risk_fields || []).forEach((r) => lines.push(`  - ${r}`));
  lines.push('');
  lines.push('NEXT ACTIONS');
  next_actions.forEach((a) => lines.push(`  - ${a}`));

  return {
    title: `Internal Summary — ${shipment?.shipment_name || ''}`,
    content: lines.join('\n'),
    content_json,
  };
}
