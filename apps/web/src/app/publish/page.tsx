'use client';

import { FormEvent, useEffect, useState } from 'react';
import { Button, Card } from '@zoneforge/ui';
import { useAuth } from '@/lib/auth';

export default function PublishPage() {
  const { environmentId, headers, setEnvironmentId } = useAuth();
  const [envs, setEnvs] = useState<Array<{ id: string; name: string }>>([]);
  const [result, setResult] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    domainName: '',
    subdomain: '',
    targetHost: '',
    targetPort: 80,
    dryRun: true,
    sslEnabled: true,
  });

  useEffect(() => {
    void fetch('/api/environments', { headers })
      .then((r) => r.json())
      .then((list) => {
        setEnvs(list);
        if (!environmentId && list[0]) setEnvironmentId(list[0].id);
      });
  }, [headers, environmentId, setEnvironmentId]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!environmentId) return;
    const res = await fetch(`/api/environments/${environmentId}/deployments/publish`, {
      method: 'POST',
      headers,
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setResult(JSON.stringify(data, null, 2));
  }

  return (
    <>
      <section className="zf-hero">
        <h1>Publish app</h1>
        <p>DNS OVH + proxy NPM + binding Docker — en une action (dry-run par défaut).</p>
      </section>

      <Card title="Déploiement">
        <form className="zf-form" onSubmit={onSubmit}>
          <label>
            Environnement
            <select
              value={environmentId ?? ''}
              onChange={(e) => setEnvironmentId(e.target.value || null)}
            >
              {envs.map((env) => (
                <option key={env.id} value={env.id}>
                  {env.name}
                </option>
              ))}
            </select>
          </label>
          {(
            [
              ['name', 'Nom du service'],
              ['domainName', 'Domaine (ex: example.com)'],
              ['subdomain', 'Sous-domaine (optionnel)'],
              ['targetHost', 'Cible (IP/host)'],
            ] as const
          ).map(([key, label]) => (
            <label key={key}>
              {label}
              <input
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                required={key !== 'subdomain'}
              />
            </label>
          ))}
          <label>
            Port cible
            <input
              type="number"
              value={form.targetPort}
              onChange={(e) => setForm({ ...form, targetPort: Number(e.target.value) })}
              required
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={form.dryRun}
              onChange={(e) => setForm({ ...form, dryRun: e.target.checked })}
            />{' '}
            Dry-run (aucune écriture live OVH/NPM)
          </label>
          <div className="zf-actions">
            <Button type="submit">Publish</Button>
          </div>
        </form>
        {result ? (
          <pre style={{ marginTop: '1rem', fontSize: '0.8rem', color: 'var(--zf-muted)' }}>
            {result}
          </pre>
        ) : null}
      </Card>
    </>
  );
}
