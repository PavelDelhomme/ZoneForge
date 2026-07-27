# ADR 0001 — Périmètre MVP

## Status

Accepted

## Context

Remplacer Portainer + NPM + OVH UI en un seul produit est trop large (Swarm, K8s, Nomad, ACI…).

## Decision

MVP = **Docker standalone + OVH DNS + NPM + templates + ServiceBinding + Publish + audit**.

Portainer CE peut rester une **passerelle** vers l’API Docker au début ; ZoneForge n’essaie pas de réimplémenter tous les écrans Portainer.

## Consequences

- Connecteurs providers stubbables puis branchables
- Remplacement progressif des écrans utiles
- V2/V3 pour multi-host / K8s seulement si besoin réel
