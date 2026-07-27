'use client';

import { useEffect, useState } from 'react';
import { Badge, Button, Card } from '@zoneforge/ui';
import { useAuth } from '@/lib/auth';

export default function ProxiesPage() {
  const { environmentId, headers, setEnvironmentId } = useAuth();
  const [envs, setEnvs] = useState<Array<{ id: string; name: string }>>([]);
  const [hosts, setHosts] = useState<
    Array<{
      id: string;
      domainNames: string[];
      forwardHost: string;
      forwardPort: number;
      sslEnabled: boolean;
      enabled: boolean;
    }>
  >([]);
  const [certs, setCerts] = useState<unknown[]>([]);
  const [users, setUsers] = useState<unknown[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void fetch('/api/environments', { headers })
      .then((r) => r.json())
      .then((list) => {
        setEnvs(list);
        if (!environmentId && list[0]) setEnvironmentId(list[0].id);
      });
  }, [headers, environmentId, setEnvironmentId]);

  async function load() {
    if (!environmentId) return;
    const [h, c, u] = await Promise.all([
      fetch(`/api/environments/${environmentId}/proxy-hosts`, { headers }),
      fetch(`/api/environments/${environmentId}/npm/certificates`, { headers }),
      fetch(`/api/environments/${environmentId}/npm/users`, { headers }),
    ]);
    if (h.ok) setHosts(await h.json());
    if (c.ok) setCerts(await c.json());
    if (u.ok) setUsers(await u.json());
  }

  useEffect(() => {
    void load();
  }, [environmentId, headers]);

  async function syncNpm() {
    if (!environmentId) return;
    const res = await fetch(`/api/environments/${environmentId}/sync/npm`, {
      method: 'POST',
      headers,
    });
    if (!res.ok) {
      setError('Sync NPM échouée — provider baseUrl/email/password requis');
      return;
    }
    setError(null);
    await load();
  }

  return (
    <>
      <section className="zf-hero">
        <h1>Nginx Proxy Manager</h1>
        <p>Proxy hosts, certificats et utilisateurs NPM.</p>
      </section>

      <div className="zf-actions" style={{ marginBottom: '1.25rem' }}>
        <select
          value={environmentId ?? ''}
          onChange={(e) => setEnvironmentId(e.target.value || null)}
          style={{
            background: '#0b1411',
            color: 'var(--zf-ink)',
            border: '1px solid var(--zf-line)',
            borderRadius: 10,
            padding: '0.65rem 0.8rem',
          }}
        >
          {envs.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </select>
        <Button onClick={() => void syncNpm()}>Sync NPM</Button>
      </div>

      {error ? <p style={{ color: 'var(--zf-danger)' }}>{error}</p> : null}

      <h2 style={{ fontFamily: 'var(--zf-font-display)' }}>Proxy hosts</h2>
      <div className="zf-grid">
        {hosts.map((h) => (
          <Card key={h.id} title={h.domainNames.join(', ')}>
            <p style={{ margin: '0 0 0.5rem', color: 'var(--zf-muted)' }}>
              → {h.forwardHost}:{h.forwardPort}
            </p>
            <div className="zf-actions">
              <Badge tone={h.enabled ? 'success' : 'warning'}>
                {h.enabled ? 'enabled' : 'disabled'}
              </Badge>
              <Badge tone={h.sslEnabled ? 'success' : 'neutral'}>
                {h.sslEnabled ? 'SSL' : 'no SSL'}
              </Badge>
            </div>
          </Card>
        ))}
      </div>

      <h2 style={{ fontFamily: 'var(--zf-font-display)', marginTop: '2rem' }}>
        Certificats ({certs.length}) · Users ({users.length})
      </h2>
    </>
  );
}
