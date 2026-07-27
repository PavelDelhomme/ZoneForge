'use client';

import { FormEvent, useState } from 'react';
import { Button, Card } from '@zoneforge/ui';
import { useAuth } from '@/lib/auth';

export default function LoginPage() {
  const { setToken } = useAuth();
  const [email, setEmail] = useState('admin@zoneforge.local');
  const [password, setPassword] = useState('ChangeMeNow!');
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message ?? 'Échec de connexion');
      setToken(data.accessToken);
      setMessage(`Connecté en tant que ${data.user.email}`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <section className="zf-hero">
        <h1>Connexion</h1>
        <p>Auth locale JWT pour l&apos;admin ZoneForge.</p>
      </section>
      <Card title="Identifiants">
        <form className="zf-form" onSubmit={onSubmit}>
          <label>
            Email
            <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />
          </label>
          <label>
            Mot de passe
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              required
              minLength={8}
            />
          </label>
          <div className="zf-actions">
            <Button type="submit" disabled={loading}>
              {loading ? 'Connexion…' : 'Se connecter'}
            </Button>
          </div>
          {message ? <p style={{ color: 'var(--zf-muted)', margin: 0 }}>{message}</p> : null}
        </form>
      </Card>
    </>
  );
}
