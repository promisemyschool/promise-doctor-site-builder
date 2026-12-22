import { BadRequestException } from '@nestjs/common';
import {
  BillingType,
  ServiceOffering,
} from './entities/service-offering.entity';

export type OrderItemInput = { serviceId: string; quantity?: number };

export type OrderLine = {
  serviceId: string;
  code: string;
  name: string;
  billingType: BillingType;
  unitLabel: string;
  quantity: number;
  unitPrice: number;
  total: number;
};

/** What one unit costs right now, or null when it is priced by discussion. */
export function effectivePrice(service: ServiceOffering): number | null {
  if (service.isFree) return 0;
  const value = service.offerPrice ?? service.price;
  return value === null ? null : Number(value);
}

/** Prices an order from the stored catalog only; nothing from the client is trusted. */
export function priceOrder(
  services: ServiceOffering[],
  items: OrderItemInput[],
) {
  if (!items.length)
    throw new BadRequestException('Choose at least one service');
  const byId = new Map(services.map((s) => [s.id, s]));
  const seen = new Set<string>();
  const groups = new Set<string>();
  let totalPaisa = 0;

  const lines: OrderLine[] = items.map((item) => {
    const service = byId.get(item.serviceId);
    if (!service || !service.isActive) {
      throw new BadRequestException(
        'A selected service is no longer available',
      );
    }
    if (seen.has(service.id)) {
      throw new BadRequestException(`${service.name} was selected twice`);
    }
    seen.add(service.id);
    if (service.exclusiveGroup) {
      if (groups.has(service.exclusiveGroup)) {
        throw new BadRequestException(
          `Choose only one option like ${service.name}`,
        );
      }
      groups.add(service.exclusiveGroup);
    }

    const quantity = item.quantity ?? 1;
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 500) {
      throw new BadRequestException(
        `Quantity for ${service.name} must be between 1 and 500`,
      );
    }
    if (quantity > 1 && service.billingType !== BillingType.PER_UNIT) {
      throw new BadRequestException(
        `${service.name} can only be bought once per order`,
      );
    }

    const unitPrice = effectivePrice(service);
    if (unitPrice === null) {
      throw new BadRequestException(
        `${service.name} is priced by discussion. Please contact us.`,
      );
    }
    const linePaisa = Math.round(unitPrice * 100) * quantity;
    totalPaisa += linePaisa;

    return {
      serviceId: service.id,
      code: service.code,
      name: service.name,
      billingType: service.billingType,
      unitLabel: service.unitLabel,
      quantity,
      unitPrice,
      total: linePaisa / 100,
    };
  });

  return { lines, total: totalPaisa / 100 };
}
