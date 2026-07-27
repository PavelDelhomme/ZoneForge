'use client';

import { useEffect, useState } from 'react';
import { Badge, Card } from '@zoneforge/ui';

type Template = {
  id: string;
  slug: string;
  name: string;
  category: string;
  type: string;
  description?: string | null;
};

export default function TemplatesPage() {
  const [items, setItems] = useState<Template[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const token = localStorage.getItem('zf_token');
        const res = await fetch('/api/templates', {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) throw new Error('Connecte-toi pour voir les templates');
        setItems(await res.json());
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Erreur');
      }
    }
    void load();
  }, []);

  return (
    <>
      <section className="zf-hero">
        <h1>Templates</h1>
        <p>Bibliothèque container / stack versionnée (seed MVP : ~15 essentiels).</p>
      </section>
      {error ? <p style={{ color: 'var(--zf-danger)' }}>{error}</p> : null}
      <div className="zf-grid">
        {items.map((t) => (
          <Card key={t.id} title={t.name}>
            <div className="zf-actions" style={{ marginTop: 0 }}>
              <Badge tone="success">{t.category}</Badge>
              <Badge tone="neutral">{t.type}</Badge>
            </div>
            <p style={{ margin: '0.75rem 0 0', color: 'var(--zf-muted)' }}>
              {t.description ?? t.slug}
            </p>
          </Card>
        ))}
      </div>
    </>
  );
}
