import { priceOrder } from './pricing';
import {
  BillingType,
  ServiceOffering,
} from './entities/service-offering.entity';

const service = (over: Partial<ServiceOffering>): ServiceOffering =>
  ({
    id: 'a',
    code: 'A',
    name: 'A',
    billingType: BillingType.ONE_TIME,
    price: '5000.00',
    offerPrice: null,
    isFree: false,
    unitLabel: '',
    exclusiveGroup: '',
    isActive: true,
    ...over,
  }) as ServiceOffering;

describe('priceOrder', () => {
  it('charges the offer price, multiplies units and makes free items zero', () => {
    const catalog = [
      service({ id: 'a', offerPrice: '3000.00' }),
      service({ id: 'b', billingType: BillingType.PER_UNIT, price: '1500.00' }),
      service({ id: 'c', isFree: true }),
    ];
    const result = priceOrder(catalog, [
      { serviceId: 'a' },
      { serviceId: 'b', quantity: 3 },
      { serviceId: 'c' },
    ]);
    expect(result.total).toBe(7500);
    expect(result.lines.map((l) => l.total)).toEqual([3000, 4500, 0]);
  });

  it.each([
    ['unknown', [service({})], [{ serviceId: 'zzz' }]],
    ['inactive', [service({ isActive: false })], [{ serviceId: 'a' }]],
    ['unpriced', [service({ price: null })], [{ serviceId: 'a' }]],
    ['duplicate', [service({})], [{ serviceId: 'a' }, { serviceId: 'a' }]],
    [
      'quantity on a one-time item',
      [service({})],
      [{ serviceId: 'a', quantity: 2 }],
    ],
    ['empty', [service({})], []],
    [
      'two from one group',
      [
        service({ exclusiveGroup: 'seo' }),
        service({ id: 'b', exclusiveGroup: 'seo' }),
      ],
      [{ serviceId: 'a' }, { serviceId: 'b' }],
    ],
  ])('rejects %s', (_label, catalog, items) => {
    expect(() => priceOrder(catalog, items)).toThrow();
  });
});
