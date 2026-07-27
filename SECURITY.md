# Security

## Secrets

- Never commit `.env`, API tokens, OVH keys, NPM passwords, or Portainer keys.
- Provider credentials are encrypted at rest (AES-256-GCM) via `ENCRYPTION_KEY`.
- Rotate `JWT_SECRET` and `ENCRYPTION_KEY` before any public deployment.

## Reporting

Open a private security advisory on GitHub, or contact the maintainer.

## Production checklist

- [ ] Strong `JWT_SECRET` / `ENCRYPTION_KEY` (32+ chars)
- [ ] Postgres / Redis not exposed publicly
- [ ] TLS via NPM in front of ZoneForge
- [ ] Dry-run enabled by default for DNS/proxy mutations
- [ ] Audit log reviewed
