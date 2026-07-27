import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ContainersService {
  constructor(private readonly prisma: PrismaService) {}

  list(environmentId: string) {
    return this.prisma.container.findMany({
      where: { environmentId },
      orderBy: { name: 'asc' },
    });
  }

  upsertLocal(data: {
    environmentId: string;
    name: string;
    image?: string;
    status?: string;
    providerRef?: string;
  }) {
    return this.prisma.container.upsert({
      where: {
        environmentId_name: { environmentId: data.environmentId, name: data.name },
      },
      create: data,
      update: {
        image: data.image,
        status: data.status,
        providerRef: data.providerRef,
        lastSyncedAt: new Date(),
      },
    });
  }
}
