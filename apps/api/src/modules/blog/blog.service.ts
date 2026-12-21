import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BlogCategory } from './entities/blog-category.entity';
import { BlogPost } from './entities/blog-post.entity';
import { BlogPostStatus } from './entities/blog-status.enum';
import { Website } from '../websites/entities/website.entity';
import { TenantContextService } from '../../common/services/tenant-context.service';
import { AuthUser } from '../../common/decorators/current-user.decorator';
import {
  CreateCategoryDto,
  CreatePostDto,
  UpdateCategoryDto,
  UpdatePostDto,
} from './dto/blog.dto';
import { WebsiteStatus } from '../websites/entities/website-status.enum';

@Injectable()
export class BlogService {
  constructor(
    private readonly tenantContext: TenantContextService,
    @InjectRepository(BlogCategory)
    private readonly categoriesRepo: Repository<BlogCategory>,
    @InjectRepository(BlogPost)
    private readonly postsRepo: Repository<BlogPost>,
    @InjectRepository(Website)
    private readonly websitesRepo: Repository<Website>,
  ) {}

  private async ownedWebsite(user: AuthUser, websiteId: string) {
    const ctx = await this.tenantContext.requireDoctorTenant(user);
    const website = await this.websitesRepo.findOne({
      where: { id: websiteId, tenantId: ctx.tenantId },
    });
    if (!website) throw new NotFoundException('Website not found');
    return { website, ctx };
  }

  async listCategories(user: AuthUser, websiteId: string) {
    await this.ownedWebsite(user, websiteId);
    return this.categoriesRepo.find({ where: { websiteId } });
  }

  async createCategory(
    user: AuthUser,
    websiteId: string,
    dto: CreateCategoryDto,
  ) {
    const { ctx } = await this.ownedWebsite(user, websiteId);
    const existing = await this.categoriesRepo.findOne({
      where: { websiteId, slug: dto.slug },
    });
    if (existing) throw new ConflictException('Category slug exists');
    return this.categoriesRepo.save(
      this.categoriesRepo.create({
        tenantId: ctx.tenantId,
        websiteId,
        name: dto.name,
        slug: dto.slug,
      }),
    );
  }

  async updateCategory(
    user: AuthUser,
    websiteId: string,
    categoryId: string,
    dto: UpdateCategoryDto,
  ) {
    await this.ownedWebsite(user, websiteId);
    const cat = await this.categoriesRepo.findOne({
      where: { id: categoryId, websiteId },
    });
    if (!cat) throw new NotFoundException('Category not found');
    if (dto.name !== undefined) cat.name = dto.name;
    if (dto.slug !== undefined) cat.slug = dto.slug;
    return this.categoriesRepo.save(cat);
  }

  async deleteCategory(user: AuthUser, websiteId: string, categoryId: string) {
    await this.ownedWebsite(user, websiteId);
    const cat = await this.categoriesRepo.findOne({
      where: { id: categoryId, websiteId },
    });
    if (!cat) throw new NotFoundException('Category not found');
    await this.categoriesRepo.remove(cat);
    return { deleted: true };
  }

  async listPosts(user: AuthUser, websiteId: string) {
    await this.ownedWebsite(user, websiteId);
    return this.postsRepo.find({
      where: { websiteId },
      relations: { category: true },
      order: { createdAt: 'DESC' },
    });
  }

  async createPost(user: AuthUser, websiteId: string, dto: CreatePostDto) {
    const { ctx } = await this.ownedWebsite(user, websiteId);
    const existing = await this.postsRepo.findOne({
      where: { websiteId, slug: dto.slug },
    });
    if (existing) throw new ConflictException('Post slug exists');
    return this.postsRepo.save(
      this.postsRepo.create({
        tenantId: ctx.tenantId,
        websiteId,
        authorUserId: user.id,
        categoryId: dto.categoryId ?? null,
        title: dto.title,
        slug: dto.slug,
        excerpt: dto.excerpt ?? null,
        content: dto.content,
        featuredImageUrl: dto.featuredImageUrl ?? null,
        status: BlogPostStatus.DRAFT,
        seoTitle: dto.seoTitle ?? null,
        seoDescription: dto.seoDescription ?? null,
        tags: dto.tags ?? [],
      }),
    );
  }

  async updatePost(
    user: AuthUser,
    websiteId: string,
    postId: string,
    dto: UpdatePostDto,
  ) {
    await this.ownedWebsite(user, websiteId);
    const post = await this.postsRepo.findOne({
      where: { id: postId, websiteId },
    });
    if (!post) throw new NotFoundException('Post not found');
    Object.assign(post, {
      ...(dto.title !== undefined ? { title: dto.title } : {}),
      ...(dto.slug !== undefined ? { slug: dto.slug } : {}),
      ...(dto.excerpt !== undefined ? { excerpt: dto.excerpt } : {}),
      ...(dto.content !== undefined ? { content: dto.content } : {}),
      ...(dto.categoryId !== undefined ? { categoryId: dto.categoryId } : {}),
      ...(dto.featuredImageUrl !== undefined
        ? { featuredImageUrl: dto.featuredImageUrl }
        : {}),
      ...(dto.status !== undefined ? { status: dto.status } : {}),
      ...(dto.seoTitle !== undefined ? { seoTitle: dto.seoTitle } : {}),
      ...(dto.seoDescription !== undefined
        ? { seoDescription: dto.seoDescription }
        : {}),
      ...(dto.tags !== undefined ? { tags: dto.tags } : {}),
    });
    return this.postsRepo.save(post);
  }

  async publishPost(user: AuthUser, websiteId: string, postId: string) {
    await this.ownedWebsite(user, websiteId);
    const post = await this.postsRepo.findOne({
      where: { id: postId, websiteId },
    });
    if (!post) throw new NotFoundException('Post not found');
    post.status = BlogPostStatus.PUBLISHED;
    post.publishedAt = new Date();
    return this.postsRepo.save(post);
  }

  async unpublishPost(user: AuthUser, websiteId: string, postId: string) {
    await this.ownedWebsite(user, websiteId);
    const post = await this.postsRepo.findOne({
      where: { id: postId, websiteId },
    });
    if (!post) throw new NotFoundException('Post not found');
    post.status = BlogPostStatus.DRAFT;
    return this.postsRepo.save(post);
  }

  async deletePost(user: AuthUser, websiteId: string, postId: string) {
    await this.ownedWebsite(user, websiteId);
    const post = await this.postsRepo.findOne({
      where: { id: postId, websiteId },
    });
    if (!post) throw new NotFoundException('Post not found');
    await this.postsRepo.softRemove(post);
    return { deleted: true };
  }

  async publicListPosts(websiteId: string) {
    const website = await this.websitesRepo.findOne({
      where: { id: websiteId, status: WebsiteStatus.PUBLISHED },
    });
    if (!website) throw new NotFoundException('Website not found');
    return this.postsRepo.find({
      where: { websiteId, status: BlogPostStatus.PUBLISHED },
      relations: { category: true },
      order: { publishedAt: 'DESC' },
      take: 50,
    });
  }

  async publicGetPost(websiteId: string, slug: string) {
    const post = await this.postsRepo.findOne({
      where: {
        websiteId,
        slug,
        status: BlogPostStatus.PUBLISHED,
      },
      relations: { category: true },
    });
    if (!post) throw new NotFoundException('Post not found');
    return post;
  }
}
