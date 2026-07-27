import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DomainsService {
  constructor(private readonly prisma: PrismaService) {}

  list(environmentId: string) {
    return this.prisma.domain.findMany({
      where: { environmentId },
      include: { _count: { select: { records: true, bindings: true } } },
      orderBy: { name: 'asc' },
    });
  }

  create(data: {
    environmentId: string;
    name: string;
    zoneName?: string;
    hosted?: boolean;
    nameservers?: string[];
  }) {
    return this.prisma.domain.create({ data });
  }
}
