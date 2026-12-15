import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Throttle } from '@nestjs/throttler';
import { ReviewsService } from './reviews.service';
import { AdminReviewQueryDto, CreateReviewDto, ModerateReviewDto, ReviewQueryDto } from './reviews.dto';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';

@Controller()
export class ReviewsController {
  constructor(private reviews: ReviewsService) {}

  @Public()
  @Get('products/:slug/reviews')
  list(
    @Param('slug') slug: string,
    @Query() query: ReviewQueryDto,
    @CurrentUser('id') userId?: string,
  ) {
    return this.reviews.listForProduct(slug, query, userId);
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('products/:slug/reviews')
  create(
    @Param('slug') slug: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateReviewDto,
  ) {
    return this.reviews.upsert(slug, userId, dto);
  }

  @Delete('reviews/:id')
  remove(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.reviews.removeOwn(id, userId);
  }
}

@Controller('admin/reviews')
@UseGuards(RolesGuard)
@Roles(Role.ADMIN, Role.MANAGER, Role.SUPPORT)
export class AdminReviewsController {
  constructor(private reviews: ReviewsService) {}

  @Get()
  list(@Query() query: AdminReviewQueryDto) {
    return this.reviews.listAdmin(query);
  }

  @Patch(':id')
  moderate(@Param('id') id: string, @Body() dto: ModerateReviewDto) {
    return this.reviews.moderate(id, dto.isPublished);
  }

  @Roles(Role.ADMIN, Role.MANAGER)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.reviews.removeAdmin(id);
  }
}
