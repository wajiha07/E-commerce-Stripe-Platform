import { Controller, Get, Param, Query } from '@nestjs/common';
import { CatalogService } from './catalog.service';
import { ProductQueryDto } from './dto/product.dto';
import { Public } from '../common/decorators/public.decorator';

@Controller('products')
export class CatalogController {
  constructor(private catalog: CatalogService) {}

  @Public()
  @Get()
  list(@Query() query: ProductQueryDto) {
    return this.catalog.list(query);
  }

  // Must be declared before ':slug'
  @Public()
  @Get('facets')
  facets(@Query('category') category?: string) {
    return this.catalog.facets(category);
  }

  @Public()
  @Get(':slug/related')
  related(@Param('slug') slug: string, @Query('limit') limit?: string) {
    return this.catalog.related(slug, limit ? Number(limit) || 4 : 4);
  }

  @Public()
  @Get(':slug')
  bySlug(@Param('slug') slug: string) {
    return this.catalog.bySlug(slug);
  }
}
