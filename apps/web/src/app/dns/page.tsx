'use client';

import { useEffect, useState } from 'react';
import { Badge, Button, Card } from '@zoneforge/ui';
import { useAuth } from '@/lib/auth';

export default function DnsPage() {
  const { environmentId, headers, setEnvironmentId } = useAuth();
  const [envs, setEnvs] = useState<Array<{ id: string; name: string }>>([]);
  const [domains, setDomains] = useState<Array<{ id: string; name: string; nameservers: string[] }>>(
    [],
  );
  const [me, setMe] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void fetch('/api/environments', { headers })
      .then((r) => r.json())
      .then((list) => {
        setEnvs(list);
        if (!environmentId && list[0]) setEnvironmentId(list[0].id);
      })
      .catch(() => setError('Auth requise'));
  }, [headers, environmentId, setEnvironmentId]);

  async function load() {
    if (!environmentId) return;
    const [dRes, meRes] = await Promise.all([
      fetch(`/api/environments/${environmentId}/domains`, { headers }),
      fetch(`/api/environments/${environmentId}/ovh/me`, { headers }),
    ]);
    if (dRes.ok) setDomains(await dRes.json());
    if (meRes.ok) setMe(await meRes.json());
  }

  useEffect(() => {
    void load();
  }, [environmentId, headers]);

  async function syncOvh() {
    if (!environmentId) return;
    setError(null);
    const res = await fetch(`/api/environments/${environmentId}/sync/ovh`, {
      method: 'POST',
      headers,
    });
    if (!res.ok) {
      setError('Sync OVH échouée — ajoute un provider OVH (appKey/appSecret/consumerKey)');
      return;
    }
    await load();
  }

  return (
    <>
      <section className="zf-hero">
        <h1>DNS OVH</h1>
        <p>Zones, records et compte utilisateur OVH — dans ZoneForge.</p>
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
        <Button onClick={() => void syncOvh()}>Sync OVH</Button>
      </div>

      {error ? <p style={{ color: 'var(--zf-danger)' }}>{error}</p> : null}

      {me ? (
        <Card title="Compte OVH (/me)">
          <p style={{ margin: 0, color: 'var(--zf-muted)' }}>
            {String(me.firstname ?? '')} {String(me.name ?? '')} — {String(me.email ?? me.nichandle)}
          </p>
        </Card>
      ) : null}

      <div className="zf-grid" style={{ marginTop: '1rem' }}>
        {domains.map((d) => (
          <Card key={d.id} title={d.name}>
            <Badge tone="neutral">{d.nameservers?.length ?? 0} NS</Badge>
            <a href={`/dns/${d.id}`} style={{ display: 'block', marginTop: '0.75rem' }}>
              <Button variant="secondary">Voir les records</Button>
            </a>
          </Card>
        ))}
      </div>
    </>
  );
}
