import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Specialty } from './entities/specialty.entity';

@Injectable()
export class SpecialtiesService {
  constructor(
    @InjectRepository(Specialty)
    private readonly specialtiesRepo: Repository<Specialty>,
  ) {}

  async listActive() {
    const specialties = await this.specialtiesRepo.find({
      where: { isActive: true },
      order: { sortOrder: 'ASC', name: 'ASC' },
    });

    return specialties.map((s) => ({
      id: s.id,
      slug: s.slug,
      name: s.name,
      description: s.description,
      iconUrl: s.iconUrl,
      sortOrder: s.sortOrder,
    }));
  }
}
