'use client';

import { FormEvent, useEffect, useState } from 'react';
import { Badge, Button, Card } from '@zoneforge/ui';

type Environment = { id: string; name: string; description?: string | null };

function authHeaders(): HeadersInit {
  const token = typeof window !== 'undefined' ? localStorage.getItem('zf_token') : null;
  return token
    ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
    : { 'Content-Type': 'application/json' };
}

export default function EnvironmentsPage() {
  const [items, setItems] = useState<Environment[]>([]);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setError(null);
    try {
      const res = await fetch('/api/environments', { headers: authHeaders() });
      if (!res.ok) throw new Error('Impossible de charger (connecte-toi d’abord)');
      setItems(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur');
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/environments', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ name }),
    });
    if (!res.ok) {
      setError('Création refusée');
      return;
    }
    setName('');
    await load();
  }

  return (
    <>
      <section className="zf-hero">
        <h1>Environnements</h1>
        <p>Un environnement regroupe credentials OVH / NPM / Docker et leurs ressources.</p>
      </section>

      <div className="zf-grid" style={{ marginBottom: '1.5rem' }}>
        <Card title="Nouveau">
          <form className="zf-form" onSubmit={onCreate}>
            <label>
              Nom
              <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
            </label>
            <Button type="submit">Créer</Button>
          </form>
        </Card>
        <Card title="Aide">
          <p style={{ margin: 0, color: 'var(--zf-muted)' }}>
            Après création : ajoute les providers, lance une sync, puis Publish app.
          </p>
        </Card>
      </div>

      {error ? <p style={{ color: 'var(--zf-danger)' }}>{error}</p> : null}

      <div className="zf-grid">
        {items.map((env) => (
          <Card key={env.id} title={env.name}>
            <p style={{ margin: '0 0 0.75rem', color: 'var(--zf-muted)' }}>
              {env.description ?? 'Sans description'}
            </p>
            <Badge tone="neutral">{env.id.slice(0, 8)}…</Badge>
          </Card>
        ))}
      </div>
    </>
  );
}
