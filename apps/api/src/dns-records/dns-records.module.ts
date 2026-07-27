import { Module } from '@nestjs/common';
import { DnsRecordsService } from './dns-records.service';
import { DnsRecordsController } from './dns-records.controller';

@Module({
  providers: [DnsRecordsService],
  controllers: [DnsRecordsController],
  exports: [DnsRecordsService],
})
export class DnsRecordsModule {}
