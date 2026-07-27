# API mapping (V1 stubs → live)

## OVH

| ZoneForge | OVH API (cible) |
|---|---|
| list domains | `GET /domain` / `GET /domain/zone` |
| list records | `GET /domain/zone/{zone}/record` |
| upsert record | `POST/PUT /domain/zone/{zone}/record` |
| refresh | `POST /domain/zone/{zone}/refresh` |

Notes : distinguer zone `hosted` vs `external`, nameservers, glue records.

## Nginx Proxy Manager

| ZoneForge | NPM API |
|---|---|
| auth | `POST /api/tokens` |
| list proxy hosts | `GET /api/nginx/proxy-hosts` |
| upsert | `POST/PUT /api/nginx/proxy-hosts` |
| certificates | `GET /api/nginx/certificates` |

## Docker / Portainer

| ZoneForge | Source |
|---|---|
| containers | Docker Engine `/containers/json` ou Portainer `/endpoints/{id}/docker/...` |
| images / networks / volumes | idem |
| stacks | Portainer stacks API ou `docker compose` |

Références :
- https://docs.portainer.io/api/docs
- https://deepwiki.com/NginxProxyManager/nginx-proxy-manager/8.3-proxy-hosts-api
