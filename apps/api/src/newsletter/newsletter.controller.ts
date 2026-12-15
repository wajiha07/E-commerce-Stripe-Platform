import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Role } from '@prisma/client';
import { IsEmail, IsOptional, IsString, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';
import { PrismaService } from '../prisma/prisma.service';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';

class SubscribeDto {
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  source?: string;
}

class ListQuery {
  @IsOptional()
  @Type(() => Number)
  page?: number;
}

@Controller()
export class NewsletterController {
  constructor(private prisma: PrismaService) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('newsletter/subscribe')
  async subscribe(@Body() dto: SubscribeDto) {
    const email = dto.email.trim().toLowerCase();
    await this.prisma.newsletterSubscriber.upsert({
      where: { email },
      create: { email, source: dto.source },
      update: {},
    });
    // Same response whether new or existing — don't leak who is subscribed.
    return { ok: true };
  }

  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.MANAGER)
  @Get('admin/newsletter')
  async list(@Query() q: ListQuery) {
    const page = Math.max(1, q.page || 1);
    const limit = 50;
    const [items, total] = await Promise.all([
      this.prisma.newsletterSubscriber.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.newsletterSubscriber.count(),
    ]);
    return { items, total, page, pages: Math.max(1, Math.ceil(total / limit)) };
  }
}
