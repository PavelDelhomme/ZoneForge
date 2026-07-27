# Architecture ZoneForge

## Vision

ZoneForge est un **control plane** qui orchestre trois systèmes déjà en place :

1. **OVH** — domaines / zones / records DNS  
2. **Nginx Proxy Manager** — proxy hosts / SSL  
3. **Docker standalone** (direct ou via Portainer API gateway)

## Objet métier central

```
Environment
  └── ProviderCredential (ovh | npm | docker | portainer)  [chiffré]
  └── Domain
        └── DnsRecord
  └── ProxyHost
  └── Container / Stack / Network / Volume / Image
  └── ServiceBinding  (domain + dns + proxy + container|stack)
  └── Deployment      (publish, dry-run, result)
AuditEvent
Template
```

## Modules API

| Module | Rôle |
|---|---|
| `auth` / `users` | JWT local |
| `environments` | Isolation multi-env |
| `providers/*` | Connecteurs OVH, NPM, Docker |
| `domains` / `dns-records` | Modèle DNS |
| `proxy-hosts` | Miroir NPM |
| `containers` / `stacks` | Miroir Docker |
| `templates` | Catalogue apps |
| `bindings` | Vue relationnelle |
| `deployments` | Publish app |
| `audit` | Traçabilité |

## Publish flow

```mermaid
sequenceDiagram
  participant UI as Web
  participant API as Nest API
  participant OVH as OVH API
  participant NPM as NPM API
  participant DB as Postgres

  UI->>API: POST .../deployments/publish
  API->>DB: create Deployment(running|dry_run)
  API->>OVH: upsert DNS record (si creds)
  API->>DB: DnsRecord + Domain
  API->>NPM: upsert proxy host (si creds)
  API->>DB: ProxyHost + ServiceBinding
  API->>DB: AuditEvent(publish)
  API-->>UI: PublishAppResult
```

## Worker

Queue Redis `sync` :

- `ovh.domains`
- `npm.proxy-hosts`
- `docker.containers`

Reconciliation planifiée (semaine 2).

## Décisions

Voir [ADR](./adr/0001-mvp-scope.md).
