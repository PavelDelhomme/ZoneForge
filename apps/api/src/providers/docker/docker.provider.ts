import { Injectable, Logger } from '@nestjs/common';

export interface DockerCredentials {
  /** Prefer portainer gateway — safer than raw docker.sock */
  mode: 'engine' | 'portainer';
  baseUrl: string;
  /** Portainer X-API-Key or JWT Bearer */
  token: string;
  endpointId?: string;
}

export interface DockerContainerSummary {
  id: string;
  name: string;
  image: string;
  status: string;
  state?: string;
  ports?: unknown;
  labels?: Record<string, string>;
}

export interface DockerImageSummary {
  id: string;
  tags: string[];
  sizeBytes?: number;
  created?: number;
}

export interface DockerNetworkSummary {
  id: string;
  name: string;
  driver?: string;
  scope?: string;
}

export interface DockerVolumeSummary {
  name: string;
  driver?: string;
  mountpoint?: string;
  labels?: Record<string, string>;
}

export interface PortainerStackSummary {
  Id: number;
  Name: string;
  Status?: number;
  EndpointId?: number;
  Type?: number;
}

export interface PortainerUserSummary {
  Id: number;
  Username: string;
  Role?: number;
}

/**
 * Docker via Portainer API gateway (recommended) or Engine HTTP API.
 * @see https://docs.portainer.io/api/examples
 */
@Injectable()
export class DockerProvider {
  private readonly logger = new Logger(DockerProvider.name);

  private authHeaders(creds: DockerCredentials): Record<string, string> {
    // Portainer accepts X-API-Key (access token) or Bearer JWT
    if (creds.token.startsWith('eyJ')) {
      return { Authorization: `Bearer ${creds.token}`, Accept: 'application/json' };
    }
    return { 'X-API-Key': creds.token, Accept: 'application/json' };
  }

  private dockerBase(creds: DockerCredentials) {
    const root = creds.baseUrl.replace(/\/$/, '');
    if (creds.mode === 'portainer') {
      const endpointId = creds.endpointId ?? '1';
      return `${root}/api/endpoints/${endpointId}/docker`;
    }
    return root;
  }

  private async dockerGet<T>(creds: DockerCredentials, path: string): Promise<T> {
    const url = `${this.dockerBase(creds)}${path}`;
    const res = await fetch(url, { headers: this.authHeaders(creds) });
    if (!res.ok) {
      const text = await res.text();
      this.logger.error(`Docker GET ${path} -> ${res.status} ${text}`);
      throw new Error(`Docker request failed: ${res.status}`);
    }
    return (await res.json()) as T;
  }

  private async portainerGet<T>(creds: DockerCredentials, path: string): Promise<T> {
    const url = `${creds.baseUrl.replace(/\/$/, '')}${path}`;
    const res = await fetch(url, { headers: this.authHeaders(creds) });
    if (!res.ok) {
      throw new Error(`Portainer request failed: ${res.status}`);
    }
    return (await res.json()) as T;
  }

  async listContainers(creds: DockerCredentials): Promise<DockerContainerSummary[]> {
    type Raw = {
      Id: string;
      Names?: string[];
      Image: string;
      Status: string;
      State: string;
      Ports?: unknown;
      Labels?: Record<string, string>;
    };
    const raw = await this.dockerGet<Raw[]>(creds, '/containers/json?all=true');
    return raw.map((c) => ({
      id: c.Id,
      name: (c.Names?.[0] ?? c.Id).replace(/^\//, ''),
      image: c.Image,
      status: c.Status,
      state: c.State,
      ports: c.Ports,
      labels: c.Labels,
    }));
  }

  async listImages(creds: DockerCredentials): Promise<DockerImageSummary[]> {
    type Raw = { Id: string; RepoTags?: string[] | null; Size?: number; Created?: number };
    const raw = await this.dockerGet<Raw[]>(creds, '/images/json');
    return raw.map((img) => ({
      id: img.Id,
      tags: img.RepoTags?.filter(Boolean) ?? ['<none>'],
      sizeBytes: img.Size,
      created: img.Created,
    }));
  }

  async listNetworks(creds: DockerCredentials): Promise<DockerNetworkSummary[]> {
    type Raw = { Id: string; Name: string; Driver?: string; Scope?: string };
    const raw = await this.dockerGet<Raw[]>(creds, '/networks');
    return raw.map((n) => ({
      id: n.Id,
      name: n.Name,
      driver: n.Driver,
      scope: n.Scope,
    }));
  }

  async listVolumes(creds: DockerCredentials): Promise<DockerVolumeSummary[]> {
    type Raw = {
      Volumes?: Array<{
        Name: string;
        Driver?: string;
        Mountpoint?: string;
        Labels?: Record<string, string>;
      }>;
    };
    const raw = await this.dockerGet<Raw>(creds, '/volumes');
    return (raw.Volumes ?? []).map((v) => ({
      name: v.Name,
      driver: v.Driver,
      mountpoint: v.Mountpoint,
      labels: v.Labels,
    }));
  }

  async listStacks(creds: DockerCredentials): Promise<PortainerStackSummary[]> {
    if (creds.mode !== 'portainer') return [];
    return this.portainerGet<PortainerStackSummary[]>(creds, '/api/stacks');
  }

  async listUsers(creds: DockerCredentials): Promise<PortainerUserSummary[]> {
    if (creds.mode !== 'portainer') return [];
    return this.portainerGet<PortainerUserSummary[]>(creds, '/api/users');
  }

  async listEndpoints(creds: DockerCredentials) {
    if (creds.mode !== 'portainer') return [];
    return this.portainerGet<Array<{ Id: number; Name: string; Type?: number }>>(
      creds,
      '/api/endpoints',
    );
  }

  async createStackStandalone(
    creds: DockerCredentials,
    input: { name: string; compose: string; env?: Array<{ name: string; value: string }> },
  ) {
    if (creds.mode !== 'portainer') {
      throw new Error('Stack create requires Portainer mode');
    }
    const endpointId = creds.endpointId ?? '1';
    const url = `${creds.baseUrl.replace(/\/$/, '')}/api/stacks/create/standalone/string?endpointId=${endpointId}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { ...this.authHeaders(creds), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: input.name,
        stackFileContent: input.compose,
        env: input.env ?? [],
      }),
    });
    if (!res.ok) throw new Error(`Portainer create stack failed: ${res.status}`);
    return res.json();
  }
}
