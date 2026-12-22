import { formatMoney } from './format';

export type BillingType = 'ONE_TIME' | 'MONTHLY' | 'PER_UNIT';

export type ServiceOffering = {
  id: string;
  code: string;
  name: string;
  description: string;
  billingType: BillingType;
  price: string | null;
  offerPrice: string | null;
  effectivePrice: number | null;
  isFree: boolean;
  unitLabel: string;
  priceNote: string;
  exclusiveGroup: string;
  features: string[];
  isActive: boolean;
  sortOrder: number;
};

export const MAINTENANCE_CODE = 'WEBSITE_MAINTENANCE';

/** Chosen services and their quantities, keyed by service id. */
export type Selection = Record<string, number>;

export function billingSuffix(service: ServiceOffering): string {
  if (service.billingType === 'MONTHLY') return '/ month';
  if (service.billingType === 'PER_UNIT') return `per ${service.unitLabel || 'unit'}`;
  return 'one-time';
}

export function toggleService(
  services: ServiceOffering[],
  selection: Selection,
  service: ServiceOffering,
): Selection {
  const next = { ...selection };
  if (next[service.id]) {
    delete next[service.id];
    return next;
  }
  if (service.exclusiveGroup) {
    for (const other of services) {
      if (other.exclusiveGroup === service.exclusiveGroup) delete next[other.id];
    }
  }
  next[service.id] = 1;
  return next;
}

/** For display only; the API recalculates and rejects a total that differs. */
export function orderSummary(services: ServiceOffering[], selection: Selection) {
  const items: { serviceId: string; quantity: number }[] = [];
  let monthly = 0;
  let other = 0;
  for (const service of services) {
    const quantity = selection[service.id];
    if (!quantity || service.effectivePrice === null) continue;
    items.push({ serviceId: service.id, quantity });
    const paisa = Math.round(service.effectivePrice * 100) * quantity;
    if (service.billingType === 'MONTHLY') monthly += paisa;
    else other += paisa;
  }
  return { items, monthly: monthly / 100, other: other / 100, total: (monthly + other) / 100 };
}

export function priceLabel(value: number): string {
  return value === 0 ? 'Free' : formatMoney(value);
}

/* The choice made on the public pricing section survives sign-in / sign-up. */
const STORAGE_KEY = 'doctorpages.selectedServices';

export function saveSelection(selection: Selection) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(selection));
  } catch {
    /* private mode: the doctor just picks again */
  }
}

export function loadSelection(): Selection | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Selection) : null;
  } catch {
    return null;
  }
}

export function clearSelection() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* nothing stored */
  }
}
