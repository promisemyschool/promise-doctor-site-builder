'use client';

import Link from 'next/link';
import {
  billingSuffix,
  priceLabel,
  toggleService,
  type Selection,
  type ServiceOffering,
} from '@/lib/services';
import { formatMoney } from '@/lib/format';

/** Checkbox list of services. `services` is the full catalog so grouped options stay exclusive. */
export function ServicePicker({
  services,
  selection,
  onChange,
  disabled,
}: {
  services: ServiceOffering[];
  selection: Selection;
  onChange: (next: Selection) => void;
  disabled?: boolean;
}) {
  return (
    <ul className="divide-y divide-slate-200 text-slate-900">
      {services.map((service) => {
        const price = service.effectivePrice;
        const checked = !!selection[service.id];
        const id = `service-${service.id}`;
        const struck =
          !service.isFree && service.offerPrice !== null
            ? service.price
            : service.isFree && Number(service.price) > 0
              ? (service.offerPrice ?? service.price)
              : null;
        return (
          <li key={service.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
            <input
              id={id}
              type="checkbox"
              className="h-4 w-4 accent-teal-700"
              checked={checked}
              disabled={disabled || price === null}
              onChange={() => onChange(toggleService(services, selection, service))}
            />
            <label htmlFor={id} className="min-w-0 flex-1 basis-52">
              <span className="block text-sm font-medium">{service.name}</span>
              {service.description ? (
                <span className="block text-xs text-slate-500">{service.description}</span>
              ) : null}
            </label>
            {checked && service.billingType === 'PER_UNIT' ? (
              <label className="flex items-center gap-1.5 text-xs text-slate-600">
                Qty
                <input
                  type="number"
                  min={1}
                  max={500}
                  className="w-16 rounded-md border border-slate-300 px-2 py-1 text-sm"
                  value={selection[service.id]}
                  disabled={disabled}
                  onChange={(event) => {
                    const quantity = Math.floor(Number(event.target.value));
                    onChange({
                      ...selection,
                      [service.id]: Math.min(500, Math.max(1, quantity || 1)),
                    });
                  }}
                />
              </label>
            ) : null}
            <div className="ml-auto text-right text-sm">
              {price === null ? (
                <>
                  <span className="block font-medium">{service.priceNote || 'Price on request'}</span>
                  <Link href="/#contact" className="text-xs text-teal-700 underline">
                    Contact us
                  </Link>
                </>
              ) : (
                <>
                  {struck !== null ? (
                    <s className="mr-1.5 text-xs text-slate-400">{formatMoney(struck)}</s>
                  ) : null}
                  <span className="font-semibold">{priceLabel(price)}</span>
                  <span className="block text-xs text-slate-500">
                    {billingSuffix(service)}
                    {service.priceNote ? ` ${service.priceNote}` : ''}
                  </span>
                </>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
