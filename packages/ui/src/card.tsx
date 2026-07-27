import type { ReactNode } from 'react';

export function Card({
  title,
  children,
  className = '',
}: {
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`zf-card ${className}`.trim()}>
      {title ? <h2 className="zf-card-title">{title}</h2> : null}
      <div className="zf-card-body">{children}</div>
    </section>
  );
}
