import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ProxyHostsService {
  constructor(private readonly prisma: PrismaService) {}

  list(environmentId: string) {
    return this.prisma.proxyHost.findMany({
      where: { environmentId },
      orderBy: { createdAt: 'desc' },
    });
  }

  create(data: {
    environmentId: string;
    domainNames: string[];
    forwardHost: string;
    forwardPort: number;
    forwardScheme?: string;
    sslEnabled?: boolean;
  }) {
    return this.prisma.proxyHost.create({ data });
  }
}
