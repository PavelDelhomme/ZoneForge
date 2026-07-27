import { Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SyncService } from './sync.service';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('sync')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('environments/:environmentId')
export class SyncController {
  constructor(
    private readonly sync: SyncService,
    private readonly prisma: PrismaService,
  ) {}

  @Post('sync')
  syncAll(@Param('environmentId') environmentId: string, @Req() req: { user: { id: string } }) {
    return this.sync.syncAll(environmentId, req.user.id);
  }

  @Post('sync/ovh')
  syncOvh(@Param('environmentId') environmentId: string, @Req() req: { user: { id: string } }) {
    return this.sync.syncOvh(environmentId, req.user.id);
  }

  @Post('sync/npm')
  syncNpm(@Param('environmentId') environmentId: string, @Req() req: { user: { id: string } }) {
    return this.sync.syncNpm(environmentId, req.user.id);
  }

  @Post('sync/docker')
  syncDocker(@Param('environmentId') environmentId: string, @Req() req: { user: { id: string } }) {
    return this.sync.syncDocker(environmentId, req.user.id);
  }

  @Get('ovh/me')
  ovhMe(@Param('environmentId') environmentId: string) {
    return this.sync.ovhMe(environmentId);
  }

  @Get('npm/users')
  npmUsers(@Param('environmentId') environmentId: string) {
    return this.sync.npmUsers(environmentId);
  }

  @Get('npm/certificates')
  npmCertificates(@Param('environmentId') environmentId: string) {
    return this.sync.npmCertificates(environmentId);
  }

  @Get('portainer/users')
  portainerUsers(@Param('environmentId') environmentId: string) {
    return this.sync.portainerUsers(environmentId);
  }

  @Get('images')
  async images(@Param('environmentId') environmentId: string) {
    const items = await this.prisma.image.findMany({
      where: { environmentId },
      orderBy: { name: 'asc' },
    });
    return items.map((i) => ({
      ...i,
      sizeBytes: i.sizeBytes?.toString() ?? null,
    }));
  }

  @Get('networks')
  networks(@Param('environmentId') environmentId: string) {
    return this.prisma.network.findMany({
      where: { environmentId },
      orderBy: { name: 'asc' },
    });
  }

  @Get('volumes')
  volumes(@Param('environmentId') environmentId: string) {
    return this.prisma.volume.findMany({
      where: { environmentId },
      orderBy: { name: 'asc' },
    });
  }

  @Get('overview')
  async overview(@Param('environmentId') environmentId: string) {
    const [domains, proxies, containers, stacks, images, networks, volumes, bindings, deployments] =
      await Promise.all([
        this.prisma.domain.count({ where: { environmentId } }),
        this.prisma.proxyHost.count({ where: { environmentId } }),
        this.prisma.container.count({ where: { environmentId } }),
        this.prisma.stack.count({ where: { environmentId } }),
        this.prisma.image.count({ where: { environmentId } }),
        this.prisma.network.count({ where: { environmentId } }),
        this.prisma.volume.count({ where: { environmentId } }),
        this.prisma.serviceBinding.count({ where: { environmentId } }),
        this.prisma.deployment.count({ where: { environmentId } }),
      ]);
    return {
      domains,
      proxies,
      containers,
      stacks,
      images,
      networks,
      volumes,
      bindings,
      deployments,
    };
  }
}
