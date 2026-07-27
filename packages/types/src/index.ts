/** Shared domain types for ZoneForge control plane */

export type ProviderKind = 'ovh' | 'npm' | 'docker' | 'portainer';

export type DnsRecordType =
  | 'A'
  | 'AAAA'
  | 'CNAME'
  | 'MX'
  | 'TXT'
  | 'SRV'
  | 'NS'
  | 'CAA'
  | 'DKIM'
  | 'DMARC';

export type TemplateKind = 'container' | 'stack';

export type DeploymentStatus =
  | 'pending'
  | 'running'
  | 'succeeded'
  | 'failed'
  | 'rolled_back'
  | 'dry_run';

export type AuditAction = 'create' | 'update' | 'delete' | 'sync' | 'publish' | 'login';

/** domain -> dns record -> proxy host -> container/stack */
export interface ServiceBindingView {
  id: string;
  name: string;
  domainName?: string;
  dnsRecordId?: string;
  proxyHostId?: string;
  containerId?: string;
  stackId?: string;
  environmentId: string;
}

export interface PublishAppRequest {
  bindingId?: string;
  name: string;
  environmentId: string;
  domainName: string;
  subdomain?: string;
  targetHost: string;
  targetPort: number;
  containerId?: string;
  stackId?: string;
  sslEnabled?: boolean;
  dryRun?: boolean;
}

export interface PublishAppResult {
  deploymentId: string;
  dryRun: boolean;
  dnsRecord?: { id: string; type: DnsRecordType; name: string; value: string };
  proxyHost?: { id: string; domainNames: string[]; forwardHost: string; forwardPort: number };
  status: DeploymentStatus;
}

export interface AppTemplatePort {
  host?: string;
  container: string;
  protocol?: 'tcp' | 'udp';
}

export interface AppTemplate {
  id: string;
  type: TemplateKind;
  name: string;
  image?: string;
  category: string;
  description?: string;
  icon?: string;
  ports?: AppTemplatePort[];
  volumes?: string[];
  env?: Array<{ name: string; default?: string; required?: boolean }>;
  healthcheck?: {
    test: string[];
    interval?: string;
    timeout?: string;
    retries?: number;
  };
  compose?: string;
  labels?: Record<string, string>;
  compatibility?: string[];
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
