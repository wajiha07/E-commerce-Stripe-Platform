import type { CSSProperties } from 'react';

export function Skeleton({ style, className = '' }: { style?: CSSProperties; className?: string }) {
  return <span className={`skeleton ${className}`} style={style} aria-hidden="true" />;
}

export function ProductGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid-products" aria-busy="true" aria-label="Loading products">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} style={{ display: 'grid', gap: '0.6rem' }}>
          <Skeleton style={{ aspectRatio: '3 / 4', width: '100%' }} />
          <Skeleton style={{ height: 14, width: '70%' }} />
          <Skeleton style={{ height: 14, width: '35%' }} />
        </div>
      ))}
    </div>
  );
}

export function PageLoader() {
  return (
    <div className="page-loader" role="status" aria-live="polite">
      <span className="spinner" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
