import { Injectable, NotFoundException } from '@nestjs/common';
import { DnsRecordType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ProvidersService } from './providers.service';
import { OvhProvider, type OvhCredentials } from './ovh/ovh.provider';
import { NpmProvider, type NpmCredentials } from './npm/npm.provider';
import { DockerProvider, type DockerCredentials } from './docker/docker.provider';
import { AuditService } from '../audit/audit.service';

function mapDnsType(fieldType: string): DnsRecordType {
  const allowed = Object.values(DnsRecordType) as string[];
  return (allowed.includes(fieldType) ? fieldType : 'TXT') as DnsRecordType;
}

@Injectable()
export class SyncService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly providers: ProvidersService,
    private readonly ovh: OvhProvider,
    private readonly npm: NpmProvider,
    private readonly docker: DockerProvider,
    private readonly audit: AuditService,
  ) {}

  private async ovhCreds(environmentId: string): Promise<OvhCredentials> {
    const cred = await this.providers.findByKind(environmentId, 'ovh');
    if (!cred) throw new NotFoundException('OVH provider not configured');
    return (await this.providers.getSecrets(cred.id)) as unknown as OvhCredentials;
  }

  private async npmCreds(environmentId: string): Promise<NpmCredentials> {
    const cred = await this.providers.findByKind(environmentId, 'npm');
    if (!cred) throw new NotFoundException('NPM provider not configured');
    return (await this.providers.getSecrets(cred.id)) as unknown as NpmCredentials;
  }

  private async dockerCreds(environmentId: string): Promise<DockerCredentials> {
    const cred =
      (await this.providers.findByKind(environmentId, 'portainer')) ??
      (await this.providers.findByKind(environmentId, 'docker'));
    if (!cred) throw new NotFoundException('Docker/Portainer provider not configured');
    const secrets = (await this.providers.getSecrets(cred.id)) as unknown as DockerCredentials;
    return {
      mode: cred.kind === 'portainer' ? 'portainer' : secrets.mode ?? 'engine',
      baseUrl: secrets.baseUrl,
      token: secrets.token,
      endpointId: secrets.endpointId,
    };
  }

  async syncOvh(environmentId: string, userId?: string) {
    const creds = await this.ovhCreds(environmentId);
    const zones = await this.ovh.listDomains(creds);
    const result = [];

    for (const zone of zones) {
      const nameservers = await this.ovh.listNameservers(creds, zone.name).catch(() => [] as string[]);
      const domain = await this.prisma.domain.upsert({
        where: { environmentId_name: { environmentId, name: zone.name } },
        create: {
          environmentId,
          name: zone.name,
          zoneName: zone.name,
          nameservers,
          lastSyncedAt: new Date(),
        },
        update: { nameservers, lastSyncedAt: new Date() },
      });

      const records = await this.ovh.listRecords(creds, zone.name);
      for (const r of records) {
        await this.prisma.dnsRecord.upsert({
          where: { id: `ovh-${zone.name}-${r.id}` },
          create: {
            id: `ovh-${zone.name}-${r.id}`,
            domainId: domain.id,
            providerRef: String(r.id),
            type: mapDnsType(r.fieldType),
            name: r.subDomain || '@',
            value: r.target,
            ttl: r.ttl,
            lastSyncedAt: new Date(),
          },
          update: {
            type: mapDnsType(r.fieldType),
            name: r.subDomain || '@',
            value: r.target,
            ttl: r.ttl,
            lastSyncedAt: new Date(),
          },
        });
      }
      result.push({ domain: zone.name, records: records.length });
    }

    await this.audit.log({
      userId,
      action: 'sync',
      resource: 'ovh',
      resourceId: environmentId,
      payload: { zones: result.length } as Prisma.InputJsonValue,
    });
    return { zones: result };
  }

  async syncNpm(environmentId: string, userId?: string) {
    const creds = await this.npmCreds(environmentId);
    const hosts = await this.npm.listProxyHosts(creds);
    for (const h of hosts) {
      await this.prisma.proxyHost.upsert({
        where: { id: `npm-${h.id}` },
        create: {
          id: `npm-${h.id}`,
          environmentId,
          providerRef: String(h.id),
          domainNames: h.domain_names,
          forwardHost: h.forward_host,
          forwardPort: h.forward_port,
          forwardScheme: h.forward_scheme,
          sslEnabled: Boolean(h.ssl_forced || h.certificate_id),
          certificateId: h.certificate_id ? String(h.certificate_id) : null,
          enabled: Boolean(h.enabled),
          lastSyncedAt: new Date(),
        },
        update: {
          domainNames: h.domain_names,
          forwardHost: h.forward_host,
          forwardPort: h.forward_port,
          forwardScheme: h.forward_scheme,
          sslEnabled: Boolean(h.ssl_forced || h.certificate_id),
          certificateId: h.certificate_id ? String(h.certificate_id) : null,
          enabled: Boolean(h.enabled),
          lastSyncedAt: new Date(),
        },
      });
    }
    await this.audit.log({
      userId,
      action: 'sync',
      resource: 'npm',
      resourceId: environmentId,
      payload: { proxyHosts: hosts.length },
    });
    return { proxyHosts: hosts.length };
  }

  async syncDocker(environmentId: string, userId?: string) {
    const creds = await this.dockerCreds(environmentId);
    const [containers, images, networks, volumes, stacks] = await Promise.all([
      this.docker.listContainers(creds),
      this.docker.listImages(creds),
      this.docker.listNetworks(creds),
      this.docker.listVolumes(creds),
      this.docker.listStacks(creds).catch(() => []),
    ]);

    for (const c of containers) {
      await this.prisma.container.upsert({
        where: { environmentId_name: { environmentId, name: c.name } },
        create: {
          environmentId,
          name: c.name,
          providerRef: c.id,
          image: c.image,
          status: c.status,
          ports: c.ports as Prisma.InputJsonValue,
          labels: (c.labels ?? {}) as Prisma.InputJsonValue,
          lastSyncedAt: new Date(),
        },
        update: {
          providerRef: c.id,
          image: c.image,
          status: c.status,
          ports: c.ports as Prisma.InputJsonValue,
          labels: (c.labels ?? {}) as Prisma.InputJsonValue,
          lastSyncedAt: new Date(),
        },
      });
    }

    for (const img of images) {
      const name = img.tags[0] ?? img.id;
      await this.prisma.image.upsert({
        where: { id: `img-${environmentId}-${img.id.slice(0, 16)}` },
        create: {
          id: `img-${environmentId}-${img.id.slice(0, 16)}`,
          environmentId,
          providerRef: img.id,
          name,
          tags: img.tags,
          sizeBytes: img.sizeBytes ? BigInt(img.sizeBytes) : null,
          lastSyncedAt: new Date(),
        },
        update: {
          name,
          tags: img.tags,
          sizeBytes: img.sizeBytes ? BigInt(img.sizeBytes) : null,
          lastSyncedAt: new Date(),
        },
      });
    }

    for (const n of networks) {
      await this.prisma.network.upsert({
        where: { environmentId_name: { environmentId, name: n.name } },
        create: {
          environmentId,
          name: n.name,
          providerRef: n.id,
          driver: n.driver,
          lastSyncedAt: new Date(),
        },
        update: { providerRef: n.id, driver: n.driver, lastSyncedAt: new Date() },
      });
    }

    for (const v of volumes) {
      await this.prisma.volume.upsert({
        where: { environmentId_name: { environmentId, name: v.name } },
        create: {
          environmentId,
          name: v.name,
          providerRef: v.name,
          driver: v.driver,
          lastSyncedAt: new Date(),
        },
        update: { driver: v.driver, lastSyncedAt: new Date() },
      });
    }

    for (const s of stacks) {
      await this.prisma.stack.upsert({
        where: { environmentId_name: { environmentId, name: s.Name } },
        create: {
          environmentId,
          name: s.Name,
          providerRef: String(s.Id),
          status: String(s.Status ?? ''),
          lastSyncedAt: new Date(),
        },
        update: {
          providerRef: String(s.Id),
          status: String(s.Status ?? ''),
          lastSyncedAt: new Date(),
        },
      });
    }

    await this.audit.log({
      userId,
      action: 'sync',
      resource: 'docker',
      resourceId: environmentId,
      payload: {
        containers: containers.length,
        images: images.length,
        networks: networks.length,
        volumes: volumes.length,
        stacks: stacks.length,
      },
    });

    return {
      containers: containers.length,
      images: images.length,
      networks: networks.length,
      volumes: volumes.length,
      stacks: stacks.length,
    };
  }

  async syncAll(environmentId: string, userId?: string) {
    const out: Record<string, unknown> = {};
    try {
      out.ovh = await this.syncOvh(environmentId, userId);
    } catch (e) {
      out.ovh = { error: e instanceof Error ? e.message : 'failed' };
    }
    try {
      out.npm = await this.syncNpm(environmentId, userId);
    } catch (e) {
      out.npm = { error: e instanceof Error ? e.message : 'failed' };
    }
    try {
      out.docker = await this.syncDocker(environmentId, userId);
    } catch (e) {
      out.docker = { error: e instanceof Error ? e.message : 'failed' };
    }
    return out;
  }

  async ovhMe(environmentId: string) {
    const creds = await this.ovhCreds(environmentId);
    return this.ovh.getMe(creds);
  }

  async npmUsers(environmentId: string) {
    const creds = await this.npmCreds(environmentId);
    return this.npm.listUsers(creds);
  }

  async npmCertificates(environmentId: string) {
    const creds = await this.npmCreds(environmentId);
    return this.npm.listCertificates(creds);
  }

  async portainerUsers(environmentId: string) {
    const creds = await this.dockerCreds(environmentId);
    return this.docker.listUsers(creds);
  }
}
