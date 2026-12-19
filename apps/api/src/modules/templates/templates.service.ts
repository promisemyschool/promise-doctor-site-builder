import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Repository } from 'typeorm';
import { Template } from './entities/template.entity';
import { Specialty } from '../specialties/entities/specialty.entity';
import {
  AssignSpecialtiesDto,
  CreateTemplateDto,
  UpdateTemplateDto,
} from './dto/create-template.dto';

@Injectable()
export class TemplatesService {
  constructor(
    @InjectRepository(Template)
    private readonly templatesRepo: Repository<Template>,
    @InjectRepository(Specialty)
    private readonly specialtiesRepo: Repository<Specialty>,
  ) {}

  async listPublished() {
    return this.templatesRepo.find({
      where: { isPublished: true, archivedAt: IsNull() },
      relations: { specialties: true, specialty: true },
      order: { family: 'ASC', variant: 'ASC' },
    });
  }

  async findOne(id: string) {
    const template = await this.templatesRepo.findOne({
      where: { id },
      relations: { specialties: true, specialty: true },
    });
    if (!template) throw new NotFoundException('Template not found');
    return template;
  }

  async adminList() {
    return this.templatesRepo.find({
      relations: { specialties: true, specialty: true },
      order: { createdAt: 'DESC' },
    });
  }

  async create(dto: CreateTemplateDto) {
    const existing = await this.templatesRepo.findOne({
      where: { slug: dto.slug },
    });
    if (existing) throw new ConflictException('Template slug already exists');

    const template = this.templatesRepo.create({
      slug: dto.slug,
      name: dto.name,
      description: dto.description ?? null,
      specialtyId: dto.specialtyId ?? null,
      family: dto.family,
      variant: dto.variant,
      previewImageUrl: dto.previewImageUrl ?? null,
      theme: dto.theme ?? {},
      defaultSections: dto.defaultSections ?? [],
      defaultPages: dto.defaultPages ?? [],
      isPublished: dto.isPublished ?? false,
      isFeatured: dto.isFeatured ?? false,
      version: 1,
    });

    if (dto.specialtyIds?.length) {
      template.specialties = await this.specialtiesRepo.findBy({
        id: In(dto.specialtyIds),
      });
    }

    return this.templatesRepo.save(template);
  }

  async update(id: string, dto: UpdateTemplateDto) {
    const template = await this.findOne(id);
    if (dto.name !== undefined) template.name = dto.name;
    if (dto.description !== undefined) template.description = dto.description;
    if (dto.specialtyId !== undefined) template.specialtyId = dto.specialtyId;
    if (dto.previewImageUrl !== undefined)
      template.previewImageUrl = dto.previewImageUrl;
    if (dto.theme !== undefined) template.theme = dto.theme;
    if (dto.defaultSections !== undefined)
      template.defaultSections = dto.defaultSections;
    if (dto.defaultPages !== undefined) template.defaultPages = dto.defaultPages;
    if (dto.isPublished !== undefined) template.isPublished = dto.isPublished;
    if (dto.isFeatured !== undefined) template.isFeatured = dto.isFeatured;
    if (dto.specialtyIds) {
      template.specialties = await this.specialtiesRepo.findBy({
        id: In(dto.specialtyIds),
      });
    }
    template.version += 1;
    return this.templatesRepo.save(template);
  }

  async publish(id: string) {
    const template = await this.findOne(id);
    template.isPublished = true;
    template.archivedAt = null;
    return this.templatesRepo.save(template);
  }

  async archive(id: string) {
    const template = await this.findOne(id);
    template.archivedAt = new Date();
    template.isPublished = false;
    return this.templatesRepo.save(template);
  }

  async feature(id: string, featured: boolean) {
    const template = await this.findOne(id);
    template.isFeatured = featured;
    return this.templatesRepo.save(template);
  }

  async assignSpecialties(id: string, dto: AssignSpecialtiesDto) {
    const template = await this.findOne(id);
    template.specialties = await this.specialtiesRepo.findBy({
      id: In(dto.specialtyIds),
    });
    return this.templatesRepo.save(template);
  }
}
