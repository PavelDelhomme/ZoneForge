import { Module } from '@nestjs/common';
import { ProxyHostsService } from './proxy-hosts.service';
import { ProxyHostsController } from './proxy-hosts.controller';

@Module({
  providers: [ProxyHostsService],
  controllers: [ProxyHostsController],
  exports: [ProxyHostsService],
})
export class ProxyHostsModule {}
