# Surveillance upstream (API / SDK / sites)

ZoneForge dépend de surfaces externes qui évoluent. Pour **mettre à jour facilement** et **être prévenu** :

## Automatisations

| Mécanisme | Rôle |
|---|---|
| [Renovate](../renovate.json) | PRs de deps npm (Nest, Prisma, `@ovhcloud/node-ovh`…) + dashboard |
| [Dependabot](../.github/dependabot.yml) | Filet de sécurité (npm, Actions, Docker images) |
| [Upstream watch](../.github/workflows/upstream-watch.yml) | Cron lundi 07:00 UTC — compare releases GitHub vs [baselines](./upstream-baselines.json) et ouvre une issue |
| [CI](../.github/workflows/ci.yml) | Build + tests sur chaque PR |

## Sources à surveiller manuellement

- OVH API console EU : https://eu.api.ovh.com/console/
- OVH SDK Node : https://github.com/ovh/node-ovh
- NPM API : https://deepwiki.com/NginxProxyManager/nginx-proxy-manager/9-api-reference
- Portainer API : https://docs.portainer.io/api/docs · https://api-docs.portainer.io/
- Docker Engine API : https://docs.docker.com/engine/api/

## Workflow de mise à jour

1. Notification Renovate / issue Upstream watch
2. Lire le changelog
3. Adapter le connecteur (`apps/api/src/providers/*`)
4. `make test` + dry-run publish
5. Bump la baseline dans `docs/upstream-baselines.json`
6. Déployer via `infra/portainer/zoneforge-stack.yml`

## Local

```bash
node scripts/check-upstream.mjs
```
