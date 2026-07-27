# Feature map — une seule interface

Objectif : remplacer le quotidien OVH Cloud + Nginx Proxy Manager + Portainer CE.

| Capacité | OVH UI | NPM UI | Portainer UI | ZoneForge |
|---|---|---|---|---|
| Zones DNS / records | ✅ | — | — | ✅ sync + CRUD + publish |
| Compte utilisateur `/me` | ✅ | — | — | ✅ lecture |
| Nameservers | ✅ | — | — | ✅ sync |
| Proxy hosts | — | ✅ | — | ✅ sync + upsert |
| Certificats SSL | — | ✅ | — | ✅ liste |
| Users NPM | — | ✅ | — | ✅ liste |
| Containers | — | — | ✅ | ✅ sync / liste |
| Stacks / compose | — | — | ✅ | ✅ sync + create (Portainer) |
| Images | — | — | ✅ | ✅ sync / liste |
| Networks | — | — | ✅ | ✅ sync / liste |
| Volumes | — | — | ✅ | ✅ sync / liste |
| Users Portainer | — | — | ✅ | ✅ liste |
| Templates apps | — | — | ✅ | ✅ catalogue seed |
| Publish DNS+proxy+service | ❌ | ❌ | ❌ | ✅ flux transverse |
| Audit log | partiel | partiel | partiel | ✅ |

## Providers credentials (chiffrés)

```json
// OVH
{ "endpoint": "ovh-eu", "appKey": "...", "appSecret": "...", "consumerKey": "..." }

// NPM
{ "baseUrl": "https://npm.example.com", "email": "...", "password": "...", "token": "optional" }

// Portainer (recommandé)
{ "mode": "portainer", "baseUrl": "https://portainer.example.com", "token": "ptr_...", "endpointId": "1" }
```

Créer via `POST /api/environments/:id/providers`.
