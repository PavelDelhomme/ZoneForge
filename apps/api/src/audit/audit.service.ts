import { Injectable } from '@nestjs/common';
import { AuditAction, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  log(input: {
    userId?: string;
    action: AuditAction;
    resource: string;
    resourceId?: string;
    payload?: Prisma.InputJsonValue;
    ip?: string;
  }) {
    return this.prisma.auditEvent.create({ data: input });
  }

  list(limit = 50) {
    return this.prisma.auditEvent.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: { user: { select: { id: true, email: true } } },
    });
  }
}
