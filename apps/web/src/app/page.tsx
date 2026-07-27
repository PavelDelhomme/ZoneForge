import { Badge, Button, Card } from '@zoneforge/ui';

export default function HomePage() {
  return (
    <>
      <section className="zf-hero">
        <h1>ZoneForge</h1>
        <p>
          Control plane personnel : un domaine, ses DNS OVH, son proxy NPM, son conteneur Docker —
          dans une seule vue relationnelle.
        </p>
        <div className="zf-actions">
          <a href="/environments">
            <Button>Ouvrir les environnements</Button>
          </a>
          <a href="/login">
            <Button variant="secondary">Se connecter</Button>
          </a>
        </div>
      </section>

      <div className="zf-grid">
        <Card title="Chaîne métier">
          <div className="zf-chain">
            <span>domain</span>
            <i>→</i>
            <span>dns</span>
            <i>→</i>
            <span>proxy</span>
            <i>→</i>
            <span>container</span>
          </div>
        </Card>
        <Card title="MVP V1">
          <p style={{ margin: 0, color: 'var(--zf-muted)' }}>
            Auth locale · OVH · NPM · Docker standalone · templates · Publish app · audit
          </p>
        </Card>
        <Card title="Statut">
          <Badge tone="warning">Scaffold prêt</Badge>
          <p style={{ margin: '0.6rem 0 0', color: 'var(--zf-muted)' }}>
            Connecteurs providers en stubs — à brancher semaine 2.
          </p>
        </Card>
      </div>
    </>
  );
}
