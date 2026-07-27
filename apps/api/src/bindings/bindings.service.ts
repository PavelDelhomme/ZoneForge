import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class BindingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  list(environmentId: string) {
    return this.prisma.serviceBinding.findMany({
      where: { environmentId },
      include: {
        domain: true,
        dnsRecord: true,
        proxyHost: true,
        container: true,
        stack: true,
      },
      orderBy: { name: 'asc' },
    });
  }

  async create(
    data: {
      environmentId: string;
      name: string;
      domainId?: string;
      dnsRecordId?: string;
      proxyHostId?: string;
      containerId?: string;
      stackId?: string;
      notes?: string;
    },
    userId?: string,
  ) {
    const binding = await this.prisma.serviceBinding.create({ data });
    await this.audit.log({
      userId,
      action: 'create',
      resource: 'service_binding',
      resourceId: binding.id,
      payload: { name: binding.name },
    });
    return binding;
  }
}
