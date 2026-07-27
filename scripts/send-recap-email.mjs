#!/usr/bin/env node
/**
 * Send a ZoneForge project recap email using EMAIL_* from .env
 * Usage: node scripts/send-recap-email.mjs
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createTransport } from 'nodemailer';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const envPath = resolve(root, '.env');

function loadEnv(path) {
  if (!existsSync(path)) throw new Error(`.env manquant: ${path}`);
  const out = {};
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    out[key] = value;
  }
  return out;
}

const env = loadEnv(envPath);
const required = [
  'EMAIL_ACCOUNT_USERNAME',
  'EMAIL_ACCOUNT_PASSWORD',
  'EMAIL_ACCOUNT_RECEIVER',
  'EMAIL_SMTP_HOST',
];
for (const key of required) {
  if (!env[key]) throw new Error(`Variable manquante: ${key}`);
}

const port = Number(env.EMAIL_SMTP_PORT ?? 465);
const secure = (env.EMAIL_SMTP_SECURE ?? 'true') === 'true';
const fromName = env.EMAIL_FROM_NAME ?? 'ZoneForge';
const repoUrl = 'https://github.com/PavelDelhomme/ZoneForge';

const html = `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8" /></head>
<body style="font-family: Georgia, serif; background:#0f1a17; color:#e8f2ec; padding:24px;">
  <div style="max-width:640px;margin:0 auto;background:#16241f;border:1px solid rgba(232,242,236,.12);border-radius:14px;padding:28px;">
    <h1 style="font-size:28px;margin:0 0 8px;color:#3ecf8e;">ZoneForge — récapitulatif</h1>
    <p style="color:#9bb5a8;margin:0 0 20px;">Control plane unifié OVH + Nginx Proxy Manager + Portainer/Docker</p>

    <h2 style="font-size:18px;color:#f0b429;">Repo public</h2>
    <p><a href="${repoUrl}" style="color:#3ecf8e;">${repoUrl}</a></p>

    <h2 style="font-size:18px;color:#f0b429;">Ce qui est prêt</h2>
    <ul style="line-height:1.6;color:#e8f2ec;">
      <li>Monorepo pnpm : apps/web (Next.js), apps/api (NestJS), apps/worker (BullMQ)</li>
      <li>Postgres + Redis via Docker Compose</li>
      <li>Providers réels : OVH (@ovhcloud/node-ovh), NPM REST, Portainer Docker gateway</li>
      <li>Sync : domains/DNS, proxy hosts, containers, stacks, images, networks, volumes</li>
      <li>Publish app (DNS + proxy + binding) avec dry-run</li>
      <li>UI : /docker, /dns, /proxies, /templates, /publish, /environments</li>
      <li>CI GitHub + Renovate/Dependabot + Upstream watch (alertes API/SDK)</li>
    </ul>

    <h2 style="font-size:18px;color:#f0b429;">Démarrage local</h2>
    <pre style="background:#0b1411;padding:12px;border-radius:8px;overflow:auto;color:#9bb5a8;">cp .env.example .env
make bootstrap
make dev</pre>
    <p>UI <code>http://localhost:3000</code> · API docs <code>http://localhost:4000/api/docs</code><br/>
    Admin seed : <code>admin@zoneforge.local</code> / <code>ChangeMeNow!</code></p>

    <h2 style="font-size:18px;color:#f0b429;">Brancher ton infra</h2>
    <ol style="line-height:1.6;">
      <li>Créer un environnement</li>
      <li>Ajouter providers <code>ovh</code>, <code>npm</code>, <code>portainer</code> (secrets chiffrés)</li>
      <li><code>POST /api/environments/:id/sync</code></li>
      <li>Utiliser Publish (dry-run d’abord)</li>
    </ol>

    <h2 style="font-size:18px;color:#f0b429;">Email SMTP</h2>
    <p style="color:#9bb5a8;">Configuré depuis <code>dev@delhomme.ovh</code> vers <code>${env.EMAIL_ACCOUNT_RECEIVER}</code> via <code>${env.EMAIL_SMTP_HOST}:${port}</code>.</p>

    <h2 style="font-size:18px;color:#f0b429;">Sécurité</h2>
    <ul style="line-height:1.6;color:#9bb5a8;">
      <li>.env jamais commit (gitignore)</li>
      <li>Changer JWT_SECRET / ENCRYPTION_KEY avant prod</li>
      <li>Mot de passe SMTP entre guillemets (caractères spéciaux &amp; @)</li>
    </ul>

    <p style="margin-top:28px;font-size:13px;color:#9bb5a8;">Envoyé automatiquement par <code>scripts/send-recap-email.mjs</code> — ZoneForge</p>
  </div>
</body>
</html>`;

const text = `ZoneForge — récapitulatif

Repo: ${repoUrl}

Prêt:
- Monorepo Next.js + NestJS + worker BullMQ
- Docker Compose (Postgres/Redis)
- Connecteurs OVH / NPM / Portainer
- Sync + Publish + UI unifiée
- CI + Renovate + Upstream watch

Démarrage:
  make bootstrap && make dev
  http://localhost:3000
  admin@zoneforge.local / ChangeMeNow!

SMTP: ${env.EMAIL_ACCOUNT_USERNAME} -> ${env.EMAIL_ACCOUNT_RECEIVER}
`;

const transporter = createTransport({
  host: env.EMAIL_SMTP_HOST,
  port,
  secure,
  auth: {
    user: env.EMAIL_ACCOUNT_USERNAME,
    pass: env.EMAIL_ACCOUNT_PASSWORD,
  },
});

const info = await transporter.sendMail({
  from: `"${fromName}" <${env.EMAIL_ACCOUNT_USERNAME}>`,
  to: env.EMAIL_ACCOUNT_RECEIVER,
  subject: 'ZoneForge — récapitulatif projet (OVH + NPM + Portainer)',
  text,
  html,
});

console.log('Email envoyé:', info.messageId);
console.log('À:', env.EMAIL_ACCOUNT_RECEIVER);
