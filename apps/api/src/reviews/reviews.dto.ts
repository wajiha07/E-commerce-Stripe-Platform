import { Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

export class CreateReviewDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  rating!: number;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  title?: string;

  @IsString()
  @MinLength(10)
  @MaxLength(2000)
  body!: string;

  @IsOptional()
  @IsIn(['small', 'true', 'large'])
  fit?: string;
}

export class ReviewQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number = 5;

  @IsOptional()
  @IsIn(['newest', 'highest', 'lowest'])
  sort?: 'newest' | 'highest' | 'lowest';
}

export class AdminReviewQueryDto extends ReviewQueryDto {
  @IsOptional()
  @IsIn(['all', 'published', 'hidden'])
  status?: 'all' | 'published' | 'hidden';

  @IsOptional()
  @IsString()
  search?: string;
}

export class ModerateReviewDto {
  @IsBoolean()
  isPublished!: boolean;
}
