import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes } from 'crypto';
import { Repository } from 'typeorm';
import {
  BillingType,
  MAINTENANCE_CODE,
  ServiceOffering,
} from './entities/service-offering.entity';
import {
  CreateServiceOfferingDto,
  UpdateServiceOfferingDto,
} from './dto/service-offering.dto';
import { effectivePrice } from './pricing';

@Injectable()
export class ServiceCatalogService {
  constructor(
    @InjectRepository(ServiceOffering)
    private readonly repo: Repository<ServiceOffering>,
  ) {}

  private present(service: ServiceOffering) {
    return { ...service, effectivePrice: effectivePrice(service) };
  }

  async list(activeOnly: boolean) {
    const services = await this.repo.find({
      where: activeOnly ? { isActive: true } : {},
      order: { sortOrder: 'ASC', createdAt: 'ASC' },
    });
    return services.map((s) => this.present(s));
  }

  findByIds(ids: string[]) {
    return this.repo.find({ where: ids.map((id) => ({ id })) });
  }

  async create(dto: CreateServiceOfferingDto) {
    const slug = dto.name
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_')
      .slice(0, 48);
    const code = `${slug}_${randomBytes(3).toString('hex').toUpperCase()}`;
    return this.save(this.repo.create({ code }), dto);
  }

  async update(id: string, dto: UpdateServiceOfferingDto) {
    const service = await this.repo.findOne({ where: { id } });
    if (!service) throw new NotFoundException('Service not found');
    return this.save(service, dto);
  }

  private async save(service: ServiceOffering, dto: UpdateServiceOfferingDto) {
    const { price, offerPrice, ...rest } = dto;
    for (const [key, value] of Object.entries(rest)) {
      if (value !== undefined && value !== null)
        Object.assign(service, { [key]: value });
    }
    if (price !== undefined)
      service.price = price === null ? null : price.toFixed(2);
    if (offerPrice !== undefined) {
      service.offerPrice = offerPrice === null ? null : offerPrice.toFixed(2);
    }
    if (service.offerPrice != null) {
      if (
        service.price == null ||
        Number(service.offerPrice) > Number(service.price)
      ) {
        throw new BadRequestException(
          'The offer price must not be higher than the regular price',
        );
      }
    }
    if (service.code === MAINTENANCE_CODE) {
      if (service.isActive === false) {
        throw new BadRequestException(
          'Website maintenance cannot be hidden: doctors need it to publish',
        );
      }
      if (service.billingType !== BillingType.MONTHLY) {
        throw new BadRequestException(
          'Website maintenance must stay a monthly service',
        );
      }
      if (!service.isFree && service.price == null) {
        throw new BadRequestException(
          'Set a price for website maintenance, or mark it free',
        );
      }
    }
    return this.present(await this.repo.save(service));
  }
}
