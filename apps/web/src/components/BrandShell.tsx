import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Brand } from '@shared/types';

const inkOn = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) || 0);
  return r * 0.299 + g * 0.587 + b * 0.114 > 160 ? '#111' : '#fff';
};

export const BrandShell = ({ brand, slug, children }: { brand: Brand; slug: string; children: ReactNode }) => (
  <div className="portal" style={{ '--brand': brand.color, '--brand-ink': inkOn(brand.color) } as CSSProperties}>
    <header className="portal-header">
      <Link to={`/s/${slug}`} className="portal-brand">
        {brand.logoUrl ? <img src={brand.logoUrl} alt={brand.name} /> : brand.name}
      </Link>
      <span className="muted small">Returns & exchanges</span>
    </header>
    <main className="portal-main">{children}</main>
  </div>
);
