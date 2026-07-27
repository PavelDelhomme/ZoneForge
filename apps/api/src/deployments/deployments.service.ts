import { Injectable } from '@nestjs/common';
import type { PublishAppRequest, PublishAppResult } from '@zoneforge/types';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { ProvidersService } from '../providers/providers.service';
import { OvhProvider, type OvhCredentials } from '../providers/ovh/ovh.provider';
import { NpmProvider, type NpmCredentials } from '../providers/npm/npm.provider';

@Injectable()
export class DeploymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly providers: ProvidersService,
    private readonly ovh: OvhProvider,
    private readonly npm: NpmProvider,
  ) {}

  list(environmentId: string) {
    return this.prisma.deployment.findMany({
      where: { environmentId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  /**
   * MVP Publish flow:
   * DNS (OVH) + Proxy host (NPM) + link container/stack + audit
   */
  async publish(req: PublishAppRequest, userId?: string): Promise<PublishAppResult> {
    const dryRun = Boolean(req.dryRun);
    const fqdn = req.subdomain ? `${req.subdomain}.${req.domainName}` : req.domainName;

    const deployment = await this.prisma.deployment.create({
      data: {
        environmentId: req.environmentId,
        bindingId: req.bindingId,
        status: dryRun ? 'dry_run' : 'running',
        dryRun,
        request: req as unknown as Prisma.InputJsonValue,
      },
    });

    try {
      const domain = await this.prisma.domain.upsert({
        where: {
          environmentId_name: {
            environmentId: req.environmentId,
            name: req.domainName,
          },
        },
        create: {
          environmentId: req.environmentId,
          name: req.domainName,
          zoneName: req.domainName,
        },
        update: {},
      });

      const ovhCred = await this.providers.findByKind(req.environmentId, 'ovh');
      let ovhResult: { id: string; dryRun: boolean } | undefined;
      if (ovhCred) {
        const secrets = await this.providers.getSecrets(ovhCred.id);
        ovhResult = await this.ovh.upsertRecord(
          secrets as unknown as OvhCredentials,
          req.domainName,
          {
            type: 'A',
            subDomain: req.subdomain ?? '',
            target: req.targetHost,
            ttl: 3600,
          },
          dryRun,
        );
      }

      const dnsRecord = await this.prisma.dnsRecord.create({
        data: {
          domainId: domain.id,
          type: 'A',
          name: req.subdomain ?? '@',
          value: req.targetHost,
          ttl: 3600,
          providerRef: ovhResult?.id,
        },
      });

      const npmCred = await this.providers.findByKind(req.environmentId, 'npm');
      let npmResult: { id: string; dryRun: boolean } | undefined;
      if (npmCred) {
        const secrets = await this.providers.getSecrets(npmCred.id);
        npmResult = await this.npm.upsertProxyHost(
          secrets as unknown as NpmCredentials,
          {
            domainNames: [fqdn],
            forwardHost: req.targetHost,
            forwardPort: req.targetPort,
            sslEnabled: req.sslEnabled ?? true,
          },
          dryRun,
        );
      }

      const proxyHost = await this.prisma.proxyHost.create({
        data: {
          environmentId: req.environmentId,
          domainNames: [fqdn],
          forwardHost: req.targetHost,
          forwardPort: req.targetPort,
          sslEnabled: req.sslEnabled ?? true,
          providerRef: npmResult?.id,
        },
      });

      const binding = await this.prisma.serviceBinding.upsert({
        where: {
          environmentId_name: {
            environmentId: req.environmentId,
            name: req.name,
          },
        },
        create: {
          environmentId: req.environmentId,
          name: req.name,
          domainId: domain.id,
          dnsRecordId: dnsRecord.id,
          proxyHostId: proxyHost.id,
          containerId: req.containerId,
          stackId: req.stackId,
        },
        update: {
          domainId: domain.id,
          dnsRecordId: dnsRecord.id,
          proxyHostId: proxyHost.id,
          containerId: req.containerId,
          stackId: req.stackId,
        },
      });

      const result: PublishAppResult = {
        deploymentId: deployment.id,
        dryRun,
        dnsRecord: {
          id: dnsRecord.id,
          type: 'A',
          name: dnsRecord.name,
          value: dnsRecord.value,
        },
        proxyHost: {
          id: proxyHost.id,
          domainNames: proxyHost.domainNames,
          forwardHost: proxyHost.forwardHost,
          forwardPort: proxyHost.forwardPort,
        },
        status: dryRun ? 'dry_run' : 'succeeded',
      };

      await this.prisma.deployment.update({
        where: { id: deployment.id },
        data: {
          bindingId: binding.id,
          status: result.status,
          result: result as unknown as Prisma.InputJsonValue,
        },
      });

      await this.audit.log({
        userId,
        action: 'publish',
        resource: 'deployment',
        resourceId: deployment.id,
        payload: { fqdn, dryRun, bindingId: binding.id },
      });

      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Publish failed';
      await this.prisma.deployment.update({
        where: { id: deployment.id },
        data: { status: 'failed', error: message },
      });
      throw error;
    }
  }
}
