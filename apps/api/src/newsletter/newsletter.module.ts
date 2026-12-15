import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { NewsletterController } from './newsletter.controller';

@Module({
  imports: [AuthModule],
  controllers: [NewsletterController],
})
export class NewsletterModule {}
