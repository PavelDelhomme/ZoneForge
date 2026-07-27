import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TemplatesService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.template.findMany({ orderBy: [{ category: 'asc' }, { name: 'asc' }] });
  }

  getBySlug(slug: string) {
    return this.prisma.template.findUnique({ where: { slug } });
  }
}
