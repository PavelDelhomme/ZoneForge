import type { Metadata } from 'next';
import './globals.css';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: 'ZoneForge',
  description: 'Control plane unifié OVH + Nginx Proxy Manager + Portainer/Docker',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <Providers>
          <div className="zf-shell">
            <header className="zf-header">
              <a href="/" className="zf-brand">
                ZoneForge
              </a>
              <nav className="zf-nav">
                <a href="/">Vue</a>
                <a href="/environments">Environnements</a>
                <a href="/docker">Docker</a>
                <a href="/dns">DNS OVH</a>
                <a href="/proxies">Proxies NPM</a>
                <a href="/templates">Templates</a>
                <a href="/publish">Publish</a>
                <a href="/login">Connexion</a>
              </nav>
            </header>
            <main className="zf-main">{children}</main>
          </div>
        </Providers>
      </body>
    </html>
  );
}
