import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class StacksService {
  constructor(private readonly prisma: PrismaService) {}

  list(environmentId: string) {
    return this.prisma.stack.findMany({
      where: { environmentId },
      orderBy: { name: 'asc' },
    });
  }

  create(data: { environmentId: string; name: string; compose?: string; status?: string }) {
    return this.prisma.stack.create({ data });
  }
}
