'use client';

import { useEffect, useState } from 'react';
import { Badge, Button, Card } from '@zoneforge/ui';
import { useAuth } from '@/lib/auth';

type Tab = 'containers' | 'stacks' | 'images' | 'networks' | 'volumes' | 'users';

export default function DockerPage() {
  const { environmentId, headers, setEnvironmentId } = useAuth();
  const [tab, setTab] = useState<Tab>('containers');
  const [items, setItems] = useState<unknown[]>([]);
  const [envs, setEnvs] = useState<Array<{ id: string; name: string }>>([]);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    void fetch('/api/environments', { headers })
      .then(async (r) => {
        if (!r.ok) throw new Error('Connecte-toi d’abord');
        return r.json();
      })
      .then((list) => {
        setEnvs(list);
        if (!environmentId && list[0]) setEnvironmentId(list[0].id);
      })
      .catch((e) => setError(e.message));
  }, [headers, environmentId, setEnvironmentId]);

  useEffect(() => {
    if (!environmentId) return;
    const path =
      tab === 'users'
        ? `/api/environments/${environmentId}/portainer/users`
        : `/api/environments/${environmentId}/${tab}`;
    void fetch(path, { headers })
      .then(async (r) => {
        if (!r.ok) throw new Error(`Chargement ${tab} impossible`);
        return r.json();
      })
      .then(setItems)
      .catch((e) => setError(e.message));
  }, [environmentId, tab, headers]);

  async function syncDocker() {
    if (!environmentId) return;
    setSyncing(true);
    setError(null);
    try {
      const res = await fetch(`/api/environments/${environmentId}/sync/docker`, {
        method: 'POST',
        headers,
      });
      if (!res.ok) throw new Error('Sync Docker échouée — vérifie le provider Portainer');
      setTab('containers');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur');
    } finally {
      setSyncing(false);
    }
  }

  return (
    <>
      <section className="zf-hero">
        <h1>Docker / Portainer</h1>
        <p>Containers, stacks, images, networks, volumes et users — via gateway Portainer.</p>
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
          <option value="">Choisir un environnement</option>
          {envs.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </select>
        <Button onClick={() => void syncDocker()} disabled={!environmentId || syncing}>
          {syncing ? 'Sync…' : 'Sync Docker'}
        </Button>
      </div>

      <div className="zf-actions" style={{ marginBottom: '1rem' }}>
        {(
          ['containers', 'stacks', 'images', 'networks', 'volumes', 'users'] as Tab[]
        ).map((t) => (
          <Button key={t} variant={tab === t ? 'primary' : 'secondary'} onClick={() => setTab(t)}>
            {t}
          </Button>
        ))}
      </div>

      {error ? <p style={{ color: 'var(--zf-danger)' }}>{error}</p> : null}

      <div className="zf-grid">
        {items.map((raw, idx) => {
          const item = raw as Record<string, unknown>;
          const title = String(
            item.name ?? item.Name ?? item.Username ?? item.id ?? item.Id ?? `#${idx}`,
          );
          return (
            <Card key={title + idx} title={title}>
              <pre
                style={{
                  margin: 0,
                  whiteSpace: 'pre-wrap',
                  fontSize: '0.75rem',
                  color: 'var(--zf-muted)',
                }}
              >
                {JSON.stringify(item, null, 2).slice(0, 500)}
              </pre>
              {item.status || item.Status ? (
                <div style={{ marginTop: '0.5rem' }}>
                  <Badge tone="success">{String(item.status ?? item.Status)}</Badge>
                </div>
              ) : null}
            </Card>
          );
        })}
      </div>
    </>
  );
}
