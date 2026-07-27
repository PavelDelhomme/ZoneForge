import { Injectable } from '@nestjs/common';
import { DnsRecordType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DnsRecordsService {
  constructor(private readonly prisma: PrismaService) {}

  listByDomain(domainId: string) {
    return this.prisma.dnsRecord.findMany({
      where: { domainId },
      orderBy: [{ type: 'asc' }, { name: 'asc' }],
    });
  }

  create(data: {
    domainId: string;
    type: DnsRecordType;
    name: string;
    value: string;
    ttl?: number;
    priority?: number;
  }) {
    return this.prisma.dnsRecord.create({ data });
  }
}
