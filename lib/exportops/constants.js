export const SHIPMENT_STATUSES = [
  'Draft',
  'Documents Uploaded',
  'Extraction Completed',
  'Review Completed',
  'Documents Generated',
  'Completed',
];

export const STATUS_STYLES = {
  Draft:                  'bg-slate-100 text-slate-700 border-slate-200',
  'Documents Uploaded':   'bg-blue-50 text-blue-700 border-blue-200',
  'Extraction Completed': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Review Completed':     'bg-amber-50 text-amber-800 border-amber-200',
  'Documents Generated':  'bg-violet-50 text-violet-700 border-violet-200',
  Completed:              'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export const PLANS = {
  free_trial: { label: 'Free Trial',  shipments: 3,  documents: 10,  badge: 'bg-amber-50 text-amber-800 border-amber-200' },
  basic:      { label: 'Basic',       shipments: 10, documents: 50,  badge: 'bg-slate-100 text-slate-700 border-slate-200' },
  premium:    { label: 'Premium',     shipments: 50, documents: 250, badge: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  consultant: { label: 'Consultant',  shipments: 0,  documents: 0,   badge: 'bg-violet-50 text-violet-700 border-violet-200' },
};

export const INCOTERMS = ['EXW','FCA','FAS','FOB','CFR','CIF','CPT','CIP','DAP','DPU','DDP'];
export const CURRENCIES = ['USD','EUR','GBP','INR','AED','JPY','CNY','SGD'];
export const PRODUCT_CATEGORIES = [
  'Engineering goods',
  'Metal parts & components',
  'Auto components',
  'Industrial machinery',
  'Hardware & tools',
  'Pumps & valves',
  'Castings & forgings',
  'Other',
];
