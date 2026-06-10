import 'server-only';

const EMPTY_ITEM = {
  product_name: '',
  product_description: '',
  hs_code: '',
  quantity: '',
  unit: '',
  unit_price: '',
  total_price: '',
  material: '',
  gross_weight_kg: '',
  net_weight_kg: '',
};

export const EMPTY_EXTRACTION = {
  seller_name: '',
  seller_address: '',
  iec_number: '',
  gstin: '',
  buyer_name: '',
  buyer_address: '',
  buyer_country: '',
  invoice_number: '',
  invoice_date: '',
  shipment_date: '',
  incoterms: '',
  currency: '',
  port_of_loading: '',
  port_of_discharge: '',
  country_of_origin: '',
  items: [],
  package_count: '',
  total_gross_weight_kg: '',
  total_net_weight_kg: '',
  missing_fields: [],
  risk_fields: [],
  confidence_notes: [],
  human_review_required: true,
};

export function emptyItem() {
  return { ...EMPTY_ITEM };
}

/**
 * Mock extraction — deterministic, never crashes.
 * Pre-fills known fields from company + shipment metadata and flags
 * everything else for human review.
 */
export function buildMockExtraction({ company, shipment, documents }) {
  const out = JSON.parse(JSON.stringify(EMPTY_EXTRACTION));

  if (company) {
    out.seller_name = company.company_name || '';
    out.seller_address = [company.address, company.city, company.state, company.country]
      .filter(Boolean)
      .join(', ');
    out.iec_number = company.iec_number || '';
    out.gstin = company.gstin || '';
    out.country_of_origin = company.country_of_origin || 'India';
    if (!shipment?.currency) out.currency = company.default_currency || '';
  }

  if (shipment) {
    out.buyer_name = shipment.buyer_name || '';
    out.buyer_address = shipment.buyer_address || '';
    out.buyer_country = shipment.buyer_country || '';
    out.invoice_number = shipment.invoice_number || '';
    out.invoice_date = shipment.invoice_date || '';
    out.shipment_date = shipment.shipment_date || '';
    out.incoterms = shipment.incoterms || '';
    out.currency = shipment.currency || out.currency || '';
    out.port_of_loading = shipment.port_of_loading || '';
    out.port_of_discharge = shipment.port_of_discharge || '';
  }

  out.items = [emptyItem()];

  // Required fields the mock cannot infer
  const requiredMap = {
    seller_name: 'Seller name',
    iec_number: 'IEC number',
    buyer_name: 'Buyer name',
    buyer_country: 'Buyer country',
    invoice_number: 'Invoice number',
    incoterms: 'Incoterms',
    currency: 'Currency',
    country_of_origin: 'Country of origin',
  };
  const missing = [];
  for (const [k, label] of Object.entries(requiredMap)) {
    if (!out[k]) missing.push(label);
  }
  missing.push('Product details (name, HS code, quantity, prices)');
  missing.push('Package count, gross/net weights');

  out.missing_fields = missing;

  out.risk_fields = [
    'HS code — requires human verification before customs filing',
    'CBAM applicability — must be confirmed by expert review',
    'Weight and package details — require human verification from packing list',
  ];

  const docCount = Array.isArray(documents) ? documents.length : 0;
  out.confidence_notes = [
    'Mock extraction populated from company + shipment metadata.',
    docCount > 0
      ? `${docCount} document(s) uploaded — full OCR/AI extraction will run in the next phase.`
      : 'No documents available for extraction.',
    'All AI outputs are drafts for human review. They do NOT claim legal, customs, tax, CBAM or regulatory correctness.',
  ];

  out.human_review_required = true;
  return out;
}

function summarize(s, max = 280) {
  if (!s) return '';
  const t = String(s);
  return t.length > max ? t.slice(0, max) + '…' : t;
}

/**
 * Main extraction entry point.
 *
 * If GLM_API_KEY is present, calls the GLM 5.1 endpoint (OpenAI-compatible).
 * On any failure (missing key, HTTP error, invalid JSON), falls back to mock.
 *
 * Returns: { json, mode: 'mock'|'glm', model_name, glm_attempted, fallback_reason? }
 */
export async function extractExportFields({ company, shipment, documents }) {
  const apiKey = process.env.GLM_API_KEY;

  if (!apiKey) {
    return {
      json: buildMockExtraction({ company, shipment, documents }),
      mode: 'mock',
      model_name: null,
      glm_attempted: false,
    };
  }

  const baseUrl =
    process.env.GLM_BASE_URL ||
    'https://open.bigmodel.cn/api/paas/v4/chat/completions';
  const model = process.env.GLM_MODEL || 'glm-5.1';

  try {
    const extractedText = (documents || [])
      .map((d) =>
        d.extracted_text
          ? `### ${d.document_type}: ${d.original_filename}\n${d.extracted_text}`
          : ''
      )
      .filter(Boolean)
      .join('\n\n');

    const contextPayload = {
      company: company
        ? {
            company_name: company.company_name,
            iec_number: company.iec_number,
            gstin: company.gstin,
            address: company.address,
            city: company.city,
            state: company.state,
            country: company.country,
            default_currency: company.default_currency,
            country_of_origin: company.country_of_origin,
            export_product_category: company.export_product_category,
          }
        : null,
      shipment: shipment
        ? {
            shipment_name: shipment.shipment_name,
            buyer_name: shipment.buyer_name,
            buyer_address: shipment.buyer_address,
            buyer_country: shipment.buyer_country,
            invoice_number: shipment.invoice_number,
            invoice_date: shipment.invoice_date,
            shipment_date: shipment.shipment_date,
            incoterms: shipment.incoterms,
            currency: shipment.currency,
            port_of_loading: shipment.port_of_loading,
            port_of_discharge: shipment.port_of_discharge,
          }
        : null,
      documents: (documents || []).map((d) => ({
        type: d.document_type,
        filename: d.original_filename,
      })),
      extracted_text: extractedText || '(no OCR text available yet)',
    };

    const system = [
      "You are ExportOps AI's extraction engine for Indian MSME exporters of engineering goods shipping to EU buyers.",
      'Return STRICT JSON only matching the provided schema. Never invent missing data. Unknown fields must be empty strings.',
      'Place every required field that you cannot confidently extract into the "missing_fields" array.',
      'Always include in "risk_fields":',
      '  - "HS code — requires human verification before customs filing"',
      '  - "CBAM applicability — must be confirmed by expert review"',
      '  - "Weight and package details — require human verification from packing list"',
      'Always set "human_review_required" to true.',
      'Never claim legal, customs, tax, CBAM or regulatory correctness. Outputs are drafts for human review.',
    ].join('\n');

    const schemaHint = JSON.stringify(EMPTY_EXTRACTION, null, 2);

    const user = [
      'Extract export-document fields from the context below.',
      'Return JSON matching this exact shape (fill unknowns with empty strings):',
      schemaHint,
      '',
      'CONTEXT:',
      JSON.stringify(contextPayload, null, 2),
    ].join('\n');

    const res = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.1,
      }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`GLM HTTP ${res.status}: ${summarize(body, 200)}`);
    }
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) throw new Error('GLM returned empty content');

    let parsed;
    try {
      parsed = typeof content === 'string' ? JSON.parse(content) : content;
    } catch (e) {
      throw new Error('GLM returned invalid JSON');
    }

    const merged = { ...EMPTY_EXTRACTION, ...parsed };
    if (!Array.isArray(merged.items)) merged.items = [];
    if (!Array.isArray(merged.missing_fields)) merged.missing_fields = [];
    if (!Array.isArray(merged.risk_fields)) merged.risk_fields = [];
    if (!Array.isArray(merged.confidence_notes)) merged.confidence_notes = [];
    merged.human_review_required = true;

    return {
      json: merged,
      mode: 'glm',
      model_name: model,
      glm_attempted: true,
    };
  } catch (err) {
    console.error('[extractExportFields] GLM failed, falling back to mock:', err?.message || err);
    return {
      json: buildMockExtraction({ company, shipment, documents }),
      mode: 'mock',
      model_name: null,
      glm_attempted: true,
      fallback_reason: err?.message || 'GLM call failed',
    };
  }
}
