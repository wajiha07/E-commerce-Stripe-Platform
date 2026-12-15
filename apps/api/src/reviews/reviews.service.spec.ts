import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { ReviewsService } from './reviews.service';

function mockPrisma(overrides: Record<string, any> = {}) {
  return {
    product: {
      findFirst: jest.fn().mockResolvedValue({ id: 'p1' }),
      update: jest.fn().mockResolvedValue({}),
    },
    orderItem: { findFirst: jest.fn().mockResolvedValue(null) },
    review: {
      upsert: jest.fn().mockImplementation(({ create }) => Promise.resolve({ id: 'r1', ...create })),
      aggregate: jest.fn().mockResolvedValue({ _avg: { rating: 4.333 }, _count: { _all: 3 } }),
      findUnique: jest.fn(),
      delete: jest.fn().mockResolvedValue({ productId: 'p1' }),
    },
    ...overrides,
  } as any;
}

describe('ReviewsService', () => {
  it('marks a review as verified when the user has a paid order for the product', async () => {
    const prisma = mockPrisma();
    prisma.orderItem.findFirst.mockResolvedValue({ id: 'oi1' });
    const svc = new ReviewsService(prisma);

    const review = await svc.upsert('coat', 'u1', { rating: 5, body: '  Wonderful quality coat  ' });

    expect(review.isVerified).toBe(true);
    expect(review.body).toBe('Wonderful quality coat');
    expect(prisma.review.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ where: { productId_userId: { productId: 'p1', userId: 'u1' } } }),
    );
  });

  it('leaves unverified when there is no qualifying purchase', async () => {
    const svc = new ReviewsService(mockPrisma());
    const review = await svc.upsert('coat', 'u1', { rating: 3, body: 'Decent but runs large' });
    expect(review.isVerified).toBe(false);
  });

  it('recalculates denormalized rating on the product, rounded to 2dp', async () => {
    const prisma = mockPrisma();
    await new ReviewsService(prisma).recalculate('p1');
    expect(prisma.product.update).toHaveBeenCalledWith({
      where: { id: 'p1' },
      data: { ratingAvg: 4.33, ratingCount: 3 },
    });
  });

  it('resets rating to 0 when no published reviews remain', async () => {
    const prisma = mockPrisma();
    prisma.review.aggregate.mockResolvedValue({ _avg: { rating: null }, _count: { _all: 0 } });
    await new ReviewsService(prisma).recalculate('p1');
    expect(prisma.product.update).toHaveBeenCalledWith({
      where: { id: 'p1' },
      data: { ratingAvg: 0, ratingCount: 0 },
    });
  });

  it('404s for an unknown product', async () => {
    const prisma = mockPrisma();
    prisma.product.findFirst.mockResolvedValue(null);
    await expect(
      new ReviewsService(prisma).upsert('nope', 'u1', { rating: 4, body: 'Long enough body' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it("refuses to delete another user's review", async () => {
    const prisma = mockPrisma();
    prisma.review.findUnique.mockResolvedValue({ id: 'r1', userId: 'someone-else', productId: 'p1' });
    await expect(new ReviewsService(prisma).removeOwn('r1', 'u1')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(prisma.review.delete).not.toHaveBeenCalled();
  });
});
