import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { OrderStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AdminReviewQueryDto, CreateReviewDto, ReviewQueryDto } from './reviews.dto';

const PURCHASED_STATUSES: OrderStatus[] = [
  OrderStatus.PAID,
  OrderStatus.PROCESSING,
  OrderStatus.SHIPPED,
  OrderStatus.DELIVERED,
];

@Injectable()
export class ReviewsService {
  constructor(private prisma: PrismaService) {}

  private async productBySlug(slug: string) {
    const product = await this.prisma.product.findFirst({
      where: { slug, isActive: true },
      select: { id: true },
    });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  private orderBy(sort?: string): Prisma.ReviewOrderByWithRelationInput[] {
    if (sort === 'highest') return [{ rating: 'desc' }, { createdAt: 'desc' }];
    if (sort === 'lowest') return [{ rating: 'asc' }, { createdAt: 'desc' }];
    return [{ createdAt: 'desc' }];
  }

  async listForProduct(slug: string, query: ReviewQueryDto, userId?: string) {
    const product = await this.productBySlug(slug);
    const page = query.page || 1;
    const limit = query.limit || 5;
    const where = { productId: product.id, isPublished: true };

    const [items, total, grouped, fitGrouped, mine] = await Promise.all([
      this.prisma.review.findMany({
        where,
        orderBy: this.orderBy(query.sort),
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          rating: true,
          title: true,
          body: true,
          fit: true,
          isVerified: true,
          createdAt: true,
          user: { select: { firstName: true, lastName: true } },
        },
      }),
      this.prisma.review.count({ where }),
      this.prisma.review.groupBy({ by: ['rating'], where, _count: { _all: true } }),
      this.prisma.review.groupBy({
        by: ['fit'],
        where: { ...where, fit: { not: null } },
        _count: { _all: true },
      }),
      userId
        ? this.prisma.review.findUnique({
            where: { productId_userId: { productId: product.id, userId } },
          })
        : null,
    ]);

    const distribution = [5, 4, 3, 2, 1].map((rating) => ({
      rating,
      count: grouped.find((g) => g.rating === rating)?._count._all || 0,
    }));
    const sum = grouped.reduce((acc, g) => acc + g.rating * g._count._all, 0);
    const count = grouped.reduce((acc, g) => acc + g._count._all, 0);

    return {
      items: items.map(({ user, ...r }) => ({
        ...r,
        author: `${user.firstName} ${user.lastName.charAt(0)}.`,
      })),
      total,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
      summary: {
        average: count ? Math.round((sum / count) * 10) / 10 : 0,
        count,
        distribution,
        fit: Object.fromEntries(fitGrouped.map((f) => [f.fit, f._count._all])),
      },
      mine,
    };
  }

  async upsert(slug: string, userId: string, dto: CreateReviewDto) {
    const product = await this.productBySlug(slug);
    const purchased = await this.prisma.orderItem.findFirst({
      where: {
        variant: { productId: product.id },
        order: { userId, status: { in: PURCHASED_STATUSES } },
      },
      select: { id: true },
    });

    const data = {
      rating: dto.rating,
      title: dto.title?.trim() || null,
      body: dto.body.trim(),
      fit: dto.fit ?? null,
      isVerified: !!purchased,
    };

    const review = await this.prisma.review.upsert({
      where: { productId_userId: { productId: product.id, userId } },
      create: { ...data, productId: product.id, userId },
      update: data,
    });
    await this.recalculate(product.id);
    return review;
  }

  async removeOwn(id: string, userId: string) {
    const review = await this.prisma.review.findUnique({ where: { id } });
    if (!review) throw new NotFoundException('Review not found');
    if (review.userId !== userId) throw new ForbiddenException();
    await this.prisma.review.delete({ where: { id } });
    await this.recalculate(review.productId);
    return { ok: true };
  }

  async listAdmin(query: AdminReviewQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const where: Prisma.ReviewWhereInput = {
      ...(query.status === 'published' ? { isPublished: true } : {}),
      ...(query.status === 'hidden' ? { isPublished: false } : {}),
      ...(query.search
        ? {
            OR: [
              { body: { contains: query.search, mode: 'insensitive' } },
              { title: { contains: query.search, mode: 'insensitive' } },
              { product: { name: { contains: query.search, mode: 'insensitive' } } },
              { user: { email: { contains: query.search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.review.findMany({
        where,
        orderBy: this.orderBy(query.sort),
        skip: (page - 1) * limit,
        take: limit,
        include: {
          product: { select: { id: true, name: true, slug: true } },
          user: { select: { id: true, email: true, firstName: true, lastName: true } },
        },
      }),
      this.prisma.review.count({ where }),
    ]);
    return { items, total, page, pages: Math.max(1, Math.ceil(total / limit)) };
  }

  async moderate(id: string, isPublished: boolean) {
    const review = await this.prisma.review.update({ where: { id }, data: { isPublished } });
    await this.recalculate(review.productId);
    return review;
  }

  async removeAdmin(id: string) {
    const review = await this.prisma.review.delete({ where: { id } });
    await this.recalculate(review.productId);
    return { ok: true };
  }

  /** Keep denormalized rating columns on Product in sync for listing/sorting. */
  async recalculate(productId: string) {
    const agg = await this.prisma.review.aggregate({
      where: { productId, isPublished: true },
      _avg: { rating: true },
      _count: { _all: true },
    });
    await this.prisma.product.update({
      where: { id: productId },
      data: {
        ratingAvg: agg._avg.rating ? Math.round(agg._avg.rating * 100) / 100 : 0,
        ratingCount: agg._count._all,
      },
    });
  }
}
