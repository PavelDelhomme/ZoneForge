import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';

export interface NpmCredentials {
  baseUrl: string;
  email: string;
  password: string;
  /** Optional long-lived token — skips login when present */
  token?: string;
}

export interface NpmProxyHost {
  id: number;
  domain_names: string[];
  forward_host: string;
  forward_port: number;
  forward_scheme: string;
  certificate_id?: number;
  ssl_forced?: boolean;
  enabled: boolean;
  meta?: Record<string, unknown>;
}

export interface NpmCertificate {
  id: number;
  nice_name?: string;
  domain_names?: string[];
  provider?: string;
  expires_on?: string;
}

export interface NpmUser {
  id: number;
  email: string;
  name?: string;
  nickname?: string;
  is_disabled?: boolean;
  roles?: string[];
}

/**
 * Nginx Proxy Manager REST client
 * @see https://deepwiki.com/NginxProxyManager/nginx-proxy-manager/9-api-reference
 */
@Injectable()
export class NpmProvider {
  private readonly logger = new Logger(NpmProvider.name);
  private tokenCache = new Map<string, { token: string; expiresAt: number }>();

  private base(creds: NpmCredentials) {
    return creds.baseUrl.replace(/\/$/, '');
  }

  private cacheKey(creds: NpmCredentials) {
    return `${this.base(creds)}::${creds.email}`;
  }

  async authenticate(creds: NpmCredentials): Promise<string> {
    if (creds.token) return creds.token;

    const key = this.cacheKey(creds);
    const cached = this.tokenCache.get(key);
    if (cached && cached.expiresAt > Date.now() + 60_000) return cached.token;

    const res = await fetch(`${this.base(creds)}/api/tokens?expiry=1y`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ identity: creds.email, secret: creds.password }),
    });
    if (!res.ok) {
      throw new UnauthorizedException(`NPM auth failed (${res.status})`);
    }
    const data = (await res.json()) as { token: string; expires?: string };
    this.tokenCache.set(key, {
      token: data.token,
      expiresAt: data.expires ? Date.parse(data.expires) : Date.now() + 86_400_000,
    });
    return data.token;
  }

  private async request<T>(
    creds: NpmCredentials,
    path: string,
    init: RequestInit = {},
  ): Promise<T> {
    const token = await this.authenticate(creds);
    const res = await fetch(`${this.base(creds)}${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init.headers ?? {}),
      },
    });
    if (!res.ok) {
      const text = await res.text();
      this.logger.error(`NPM ${init.method ?? 'GET'} ${path} -> ${res.status} ${text}`);
      throw new Error(`NPM request failed: ${res.status}`);
    }
    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  }

  listProxyHosts(creds: NpmCredentials) {
    return this.request<NpmProxyHost[]>(creds, '/api/nginx/proxy-hosts');
  }

  getProxyHost(creds: NpmCredentials, id: number) {
    return this.request<NpmProxyHost>(creds, `/api/nginx/proxy-hosts/${id}`);
  }

  listCertificates(creds: NpmCredentials) {
    return this.request<NpmCertificate[]>(creds, '/api/nginx/certificates');
  }

  listUsers(creds: NpmCredentials) {
    return this.request<NpmUser[]>(creds, '/api/users');
  }

  async upsertProxyHost(
    creds: NpmCredentials,
    host: {
      id?: number;
      domainNames: string[];
      forwardHost: string;
      forwardPort: number;
      forwardScheme?: string;
      sslEnabled?: boolean;
      certificateId?: number;
    },
    dryRun = false,
  ): Promise<{ id: string; dryRun: boolean }> {
    this.logger.log(
      `NPM upsertProxyHost ${host.domainNames.join(',')} -> ${host.forwardHost}:${host.forwardPort} dryRun=${dryRun}`,
    );
    if (dryRun) return { id: `npm-dryrun-${Date.now()}`, dryRun: true };

    const body = {
      domain_names: host.domainNames,
      forward_scheme: host.forwardScheme ?? 'http',
      forward_host: host.forwardHost,
      forward_port: host.forwardPort,
      certificate_id: host.certificateId ?? 0,
      ssl_forced: host.sslEnabled ? 1 : 0,
      caching_enabled: 0,
      block_exploits: 1,
      allow_websocket_upgrade: 1,
      http2_support: 1,
      hsts_enabled: 0,
      hsts_subdomains: 0,
      enabled: 1,
      locations: [],
      access_list_id: 0,
      advanced_config: '',
      meta: {},
    };

    if (host.id) {
      const updated = await this.request<NpmProxyHost>(creds, `/api/nginx/proxy-hosts/${host.id}`, {
        method: 'PUT',
        body: JSON.stringify(body),
      });
      return { id: String(updated.id), dryRun: false };
    }

    const existing = await this.listProxyHosts(creds);
    const match = existing.find((h) =>
      h.domain_names.some((d) => host.domainNames.includes(d)),
    );
    if (match) {
      const updated = await this.request<NpmProxyHost>(
        creds,
        `/api/nginx/proxy-hosts/${match.id}`,
        { method: 'PUT', body: JSON.stringify(body) },
      );
      return { id: String(updated.id), dryRun: false };
    }

    const created = await this.request<NpmProxyHost>(creds, '/api/nginx/proxy-hosts', {
      method: 'POST',
      body: JSON.stringify(body),
    });
    return { id: String(created.id), dryRun: false };
  }

  async deleteProxyHost(creds: NpmCredentials, id: number, dryRun = false) {
    if (dryRun) return { ok: true, dryRun: true };
    await this.request(creds, `/api/nginx/proxy-hosts/${id}`, { method: 'DELETE' });
    return { ok: true, dryRun: false };
  }
}
