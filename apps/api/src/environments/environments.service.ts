import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class EnvironmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  list() {
    return this.prisma.environment.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async get(id: string) {
    const env = await this.prisma.environment.findUnique({
      where: { id },
      include: { credentials: { select: { id: true, kind: true, name: true, createdAt: true } } },
    });
    if (!env) throw new NotFoundException('Environment not found');
    return env;
  }

  async create(data: { name: string; description?: string }, userId?: string) {
    const env = await this.prisma.environment.create({ data });
    await this.audit.log({
      userId,
      action: 'create',
      resource: 'environment',
      resourceId: env.id,
      payload: { name: env.name },
    });
    return env;
  }

  async remove(id: string, userId?: string) {
    await this.get(id);
    await this.prisma.environment.delete({ where: { id } });
    await this.audit.log({ userId, action: 'delete', resource: 'environment', resourceId: id });
    return { ok: true };
  }
}
