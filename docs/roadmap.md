# Roadmap ZoneForge

## Semaine 1 — ✅ Scaffold
- Monorepo pnpm
- Next.js + NestJS API + worker
- Prisma / PostgreSQL / Redis
- Auth locale JWT
- UI admin minimale
- Makefile + compose

## Semaine 2 — Connecteurs réels
- [ ] OVH : domaines, zones, records (signature API)
- [ ] NPM : login + proxy hosts CRUD
- [ ] Docker via Engine socket ou Portainer gateway
- [ ] Jobs BullMQ de sync périodique

## Semaine 3 — CRUD opérationnel
- [ ] DNS create/update/delete + dry-run
- [ ] Proxy hosts + certificats
- [ ] Containers / images / networks / volumes / events

## Semaine 4 — Templates & mapping
- [ ] Déploiement stack compose depuis template
- [ ] UI relationnelle domain→dns→proxy→service
- [ ] Publish app bout-en-bout live

## Semaine 5 — Prod & hardening
- [ ] Secrets UI
- [ ] Healthchecks dashboard
- [ ] Rollback DNS/proxy
- [ ] Déploiement stack Portainer sur VPS

## V2
- Multi-host Docker
- Import environnements Portainer
- Stacks versionnées + GitOps simple
- Logs / monitoring basique

## V3 (si besoin réel)
- Swarm
- Kubernetes lecture seule puis ops ciblées
- Nomad / ACI / KaaS uniquement si cas d’usage clair
