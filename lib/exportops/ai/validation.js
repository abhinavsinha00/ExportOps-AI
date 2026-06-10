// Validation engine for reviewed export fields. Used by both server and client.

function isBlank(v) {
  return v == null || String(v).trim() === '';
}
function isNumericLike(v) {
  if (v === '' || v == null) return false;
  const n = Number(v);
  return !Number.isNaN(n) && Number.isFinite(n);
}

const REQUIRED_ROOT = {
  seller_name: 'Seller name',
  iec_number: 'IEC number',
  buyer_name: 'Buyer name',
  buyer_country: 'Buyer country',
  invoice_number: 'Invoice number',
  incoterms: 'Incoterms',
  currency: 'Currency',
  country_of_origin: 'Country of origin',
};

export function validateReviewedFields(data) {
  const errors = [];
  const warnings = [];

  for (const [k, label] of Object.entries(REQUIRED_ROOT)) {
    if (isBlank(data?.[k])) errors.push(`${label} is required`);
  }

  const items = Array.isArray(data?.items) ? data.items : [];
  if (items.length === 0) {
    errors.push('At least one product item is required');
  }

  items.forEach((it, idx) => {
    const i = idx + 1;
    if (isBlank(it.product_name)) errors.push(`Item ${i}: product name is required`);

    if (!isBlank(it.quantity) && !isNumericLike(it.quantity))
      errors.push(`Item ${i}: quantity must be numeric`);
    if (!isBlank(it.unit_price) && !isNumericLike(it.unit_price))
      errors.push(`Item ${i}: unit price must be numeric`);
    if (!isBlank(it.total_price) && !isNumericLike(it.total_price))
      errors.push(`Item ${i}: total price must be numeric`);
    if (!isBlank(it.gross_weight_kg) && !isNumericLike(it.gross_weight_kg))
      errors.push(`Item ${i}: gross weight must be numeric`);
    if (!isBlank(it.net_weight_kg) && !isNumericLike(it.net_weight_kg))
      errors.push(`Item ${i}: net weight must be numeric`);

    if (
      isNumericLike(it.gross_weight_kg) &&
      isNumericLike(it.net_weight_kg) &&
      Number(it.gross_weight_kg) < Number(it.net_weight_kg)
    ) {
      errors.push(`Item ${i}: gross weight must be greater than or equal to net weight`);
    }

    if (
      isNumericLike(it.quantity) &&
      isNumericLike(it.unit_price) &&
      isNumericLike(it.total_price)
    ) {
      const expected = Number(it.quantity) * Number(it.unit_price);
      const actual = Number(it.total_price);
      const tolerance = Math.max(0.01, Math.abs(expected) * 0.01);
      if (Math.abs(expected - actual) > tolerance) {
        warnings.push(
          `Item ${i}: total price (${actual}) should match quantity × unit price (${expected.toFixed(2)})`
        );
      }
    }

    if (isBlank(it.hs_code)) {
      warnings.push(`Item ${i}: HS code requires human review`);
    } else {
      warnings.push(`Item ${i}: HS code ${it.hs_code} — verify before customs filing`);
    }
  });

  warnings.push('CBAM applicability requires expert review before EU customs filing');
  if (isBlank(data?.package_count))
    warnings.push('Package count should be verified from the packing list');
  if (isBlank(data?.total_gross_weight_kg) || isBlank(data?.total_net_weight_kg))
    warnings.push('Total gross / net weights should be verified from the packing list');

  return { errors, warnings };
}
