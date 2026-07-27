# ZoneForge

**Control plane open-source** : une seule interface pour ce que tu fais aujourd’hui dans **OVH Cloud**, **Nginx Proxy Manager** et **Portainer**.

`domain → DNS → proxy host → container/stack` + templates, publish, audit, sync.

## Accès public

- Repo : publié sur GitHub (MIT)
- Docs : [architecture](docs/architecture.md) · [feature map](docs/feature-map.md) · [upstream watch](docs/upstream-watch.md)

## Stack

| Couche | Techno |
|---|---|
| Web | Next.js |
| API | NestJS + Prisma |
| Worker | NestJS + BullMQ / Redis |
| Providers | `@ovhcloud/node-ovh`, NPM REST, Portainer Docker gateway |

## Démarrage

```bash
cp .env.example .env
make init          # env + deps + postgres/redis + migrate + seed
make up-dev        # infra + seed, prêt pour apps locales
make dev           # api :4000 · worker · web :3000
# ou stack Docker complète :
make up-full
```

### Commandes Make (style JobbingTrack)

| Commande | Rôle |
|---|---|
| `make init` | Première installation |
| `make up` | Postgres + Redis |
| `make up-full` | Stack Docker complète (api/worker/web) |
| `make up-dev` | Infra + migrate/seed → prêt pour `make dev` |
| `make up-preprod` | Stack préprod Docker |
| `make upgrade-to-prod` | Switch vers full/prod |
| `make upgrade-to-dev` | Switch vers infra + apps locales |
| `make status` / `status-watch` | État des services |
| `make logs` / `logs-api`… | Logs live (reconnexion auto) |
| `make down` / `make stop` | Arrêt |

- UI http://localhost:3000  
- Swagger http://localhost:4000/api/docs  
- Seed `admin@zoneforge.local` / `ChangeMeNow!`

## Brancher tes outils

```http
POST /api/environments/:id/providers
```

Kinds : `ovh` | `npm` | `portainer` | `docker`

Puis :

```http
POST /api/environments/:id/sync
```

Écrans UI : `/docker` · `/dns` · `/proxies` · `/templates` · `/publish`

## Mises à jour & alertes API/SDK

- **Renovate** + **Dependabot** → PRs deps automatiques
- **Upstream watch** (cron) → issue GitHub si OVH / NPM / Portainer / Docker dérivent des baselines
- Local : `node scripts/check-upstream.mjs`

Détails : [docs/upstream-watch.md](docs/upstream-watch.md)

## Sécurité

Voir [SECURITY.md](SECURITY.md). Ne jamais committer `.env`.

## Licence

MIT — [LICENSE](LICENSE)
