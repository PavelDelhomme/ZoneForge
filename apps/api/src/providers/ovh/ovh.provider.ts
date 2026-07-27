import { Injectable, Logger } from '@nestjs/common';

// Official OVH Node wrapper (CJS): https://github.com/ovh/node-ovh — package @ovhcloud/node-ovh
// eslint-disable-next-line @typescript-eslint/no-require-imports
const ovhFactory = require('@ovhcloud/node-ovh') as (opts: Record<string, string>) => {
  requestPromised: (method: string, path: string, data?: unknown) => Promise<unknown>;
};

export interface OvhCredentials {
  endpoint?: string;
  appKey: string;
  appSecret: string;
  consumerKey: string;
}

export interface OvhDomainSummary {
  name: string;
}

export interface OvhDnsRecord {
  id: number;
  fieldType: string;
  subDomain: string;
  target: string;
  ttl: number;
}

export interface OvhMe {
  nichandle?: string;
  email?: string;
  firstname?: string;
  name?: string;
  organisation?: string;
  country?: string;
  state?: string;
  language?: string;
}

@Injectable()
export class OvhProvider {
  private readonly logger = new Logger(OvhProvider.name);

  private client(creds: OvhCredentials) {
    return ovhFactory({
      endpoint: creds.endpoint ?? 'ovh-eu',
      appKey: creds.appKey,
      appSecret: creds.appSecret,
      consumerKey: creds.consumerKey,
    });
  }

  async getMe(creds: OvhCredentials): Promise<OvhMe> {
    return (await this.client(creds).requestPromised('GET', '/me')) as OvhMe;
  }

  async listDomains(creds: OvhCredentials): Promise<OvhDomainSummary[]> {
    const zones = (await this.client(creds).requestPromised('GET', '/domain/zone')) as string[];
    return zones.map((name) => ({ name }));
  }

  async listDomainProducts(creds: OvhCredentials): Promise<string[]> {
    return (await this.client(creds).requestPromised('GET', '/domain')) as string[];
  }

  async getZone(creds: OvhCredentials, zone: string) {
    return this.client(creds).requestPromised('GET', `/domain/zone/${zone}`);
  }

  async listNameservers(creds: OvhCredentials, domain: string): Promise<string[]> {
    try {
      return (await this.client(creds).requestPromised(
        'GET',
        `/domain/${domain}/nameServer`,
      )) as string[];
    } catch {
      this.logger.warn(`OVH nameservers unavailable for ${domain}`);
      return [];
    }
  }

  async listRecordIds(creds: OvhCredentials, zone: string): Promise<number[]> {
    return (await this.client(creds).requestPromised(
      'GET',
      `/domain/zone/${zone}/record`,
    )) as number[];
  }

  async getRecord(creds: OvhCredentials, zone: string, id: number): Promise<OvhDnsRecord> {
    return (await this.client(creds).requestPromised(
      'GET',
      `/domain/zone/${zone}/record/${id}`,
    )) as OvhDnsRecord;
  }

  async listRecords(creds: OvhCredentials, zone: string): Promise<OvhDnsRecord[]> {
    const ids = await this.listRecordIds(creds, zone);
    const records: OvhDnsRecord[] = [];
    for (const id of ids) {
      records.push(await this.getRecord(creds, zone, id));
    }
    return records;
  }

  async refreshZone(creds: OvhCredentials, zone: string) {
    return this.client(creds).requestPromised('POST', `/domain/zone/${zone}/refresh`);
  }

  async upsertRecord(
    creds: OvhCredentials,
    zone: string,
    record: { type: string; subDomain: string; target: string; ttl?: number },
    dryRun = false,
  ): Promise<{ id: string; dryRun: boolean }> {
    this.logger.log(
      `OVH upsertRecord zone=${zone} ${record.type} ${record.subDomain} -> ${record.target} dryRun=${dryRun}`,
    );
    if (dryRun) return { id: `ovh-dryrun-${Date.now()}`, dryRun: true };

    const existing = await this.listRecords(creds, zone);
    const match = existing.find(
      (r) =>
        r.fieldType === record.type &&
        (r.subDomain || '') === (record.subDomain || '') &&
        r.target === record.target,
    );
    if (match) return { id: String(match.id), dryRun: false };

    const sameName = existing.find(
      (r) => r.fieldType === record.type && (r.subDomain || '') === (record.subDomain || ''),
    );

    if (sameName) {
      await this.client(creds).requestPromised('PUT', `/domain/zone/${zone}/record/${sameName.id}`, {
        target: record.target,
        ttl: record.ttl ?? 3600,
      });
      await this.refreshZone(creds, zone);
      return { id: String(sameName.id), dryRun: false };
    }

    const created = (await this.client(creds).requestPromised(
      'POST',
      `/domain/zone/${zone}/record`,
      {
        fieldType: record.type,
        subDomain: record.subDomain || undefined,
        target: record.target,
        ttl: record.ttl ?? 3600,
      },
    )) as number;
    await this.refreshZone(creds, zone);
    return { id: String(created), dryRun: false };
  }

  async deleteRecord(creds: OvhCredentials, zone: string, id: number, dryRun = false) {
    if (dryRun) return { ok: true, dryRun: true };
    await this.client(creds).requestPromised('DELETE', `/domain/zone/${zone}/record/${id}`);
    await this.refreshZone(creds, zone);
    return { ok: true, dryRun: false };
  }
}
