import { Module } from '@nestjs/common';
import { BindingsService } from './bindings.service';
import { BindingsController } from './bindings.controller';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [AuditModule],
  providers: [BindingsService],
  controllers: [BindingsController],
  exports: [BindingsService],
})
export class BindingsModule {}
