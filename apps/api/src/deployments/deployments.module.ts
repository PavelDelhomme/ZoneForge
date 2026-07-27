import { Module } from '@nestjs/common';
import { DeploymentsService } from './deployments.service';
import { DeploymentsController } from './deployments.controller';
import { ProvidersModule } from '../providers/providers.module';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [ProvidersModule, AuditModule],
  providers: [DeploymentsService],
  controllers: [DeploymentsController],
  exports: [DeploymentsService],
})
export class DeploymentsModule {}
