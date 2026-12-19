import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Testimonial } from './entities/testimonial.entity';
import { TenantContextService } from '../../common/services/tenant-context.service';
import { AuthUser } from '../../common/decorators/current-user.decorator';
import {
  CreateTestimonialDto,
  UpdateTestimonialDto,
} from './dto/testimonial.dto';

@Injectable()
export class TestimonialsService {
  constructor(
    private readonly tenantContext: TenantContextService,
    @InjectRepository(Testimonial)
    private readonly testimonialsRepo: Repository<Testimonial>,
  ) {}

  async list(user: AuthUser) {
    const ctx = await this.tenantContext.requireDoctorTenant(user);
    return this.testimonialsRepo.find({
      where: { tenantId: ctx.tenantId },
      order: { sortOrder: 'ASC' },
    });
  }

  async create(user: AuthUser, dto: CreateTestimonialDto) {
    const ctx = await this.tenantContext.requireDoctorTenant(user);
    return this.testimonialsRepo.save(
      this.testimonialsRepo.create({
        doctorId: ctx.doctorId,
        tenantId: ctx.tenantId,
        patientName: dto.patientName,
        content: dto.content,
        rating: dto.rating ?? null,
        isPublished: dto.isPublished ?? false,
        consentConfirmed: dto.consentConfirmed ?? false,
        sortOrder: dto.sortOrder ?? 0,
      }),
    );
  }

  async update(user: AuthUser, id: string, dto: UpdateTestimonialDto) {
    const ctx = await this.tenantContext.requireDoctorTenant(user);
    const item = await this.testimonialsRepo.findOne({
      where: { id, tenantId: ctx.tenantId },
    });
    if (!item) throw new NotFoundException('Testimonial not found');
    Object.assign(item, {
      ...(dto.patientName !== undefined ? { patientName: dto.patientName } : {}),
      ...(dto.content !== undefined ? { content: dto.content } : {}),
      ...(dto.rating !== undefined ? { rating: dto.rating } : {}),
      ...(dto.isPublished !== undefined
        ? { isPublished: dto.isPublished }
        : {}),
      ...(dto.consentConfirmed !== undefined
        ? { consentConfirmed: dto.consentConfirmed }
        : {}),
      ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
    });
    return this.testimonialsRepo.save(item);
  }

  async remove(user: AuthUser, id: string) {
    const ctx = await this.tenantContext.requireDoctorTenant(user);
    const item = await this.testimonialsRepo.findOne({
      where: { id, tenantId: ctx.tenantId },
    });
    if (!item) throw new NotFoundException('Testimonial not found');
    await this.testimonialsRepo.remove(item);
    return { deleted: true };
  }
}
