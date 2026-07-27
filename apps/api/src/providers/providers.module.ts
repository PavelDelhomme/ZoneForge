import { Module } from '@nestjs/common';
import { OvhProvider } from './ovh/ovh.provider';
import { NpmProvider } from './npm/npm.provider';
import { DockerProvider } from './docker/docker.provider';
import { ProvidersService } from './providers.service';
import { ProvidersController } from './providers.controller';
import { SyncService } from './sync.service';
import { SyncController } from './sync.controller';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [AuditModule],
  providers: [OvhProvider, NpmProvider, DockerProvider, ProvidersService, SyncService],
  controllers: [ProvidersController, SyncController],
  exports: [OvhProvider, NpmProvider, DockerProvider, ProvidersService, SyncService],
})
export class ProvidersModule {}
