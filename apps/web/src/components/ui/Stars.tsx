import { Icon } from './Icon';

export function Stars({ value, size = 14, label = true }: { value: number; size?: number; label?: boolean }) {
  const rounded = Math.round(value * 2) / 2;
  return (
    <span className="stars" role={label ? 'img' : undefined} aria-label={label ? `${value.toFixed(1)} out of 5 stars` : undefined}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = rounded >= i ? 1 : rounded >= i - 0.5 ? 0.5 : 0;
        return (
          <span key={i} className="stars__star" style={{ width: size, height: size }}>
            <Icon name="star" size={size} className="stars__empty" />
            {fill > 0 ? (
              <span className="stars__fill" style={{ width: `${fill * 100}%` }}>
                <Icon name="star" size={size} filled />
              </span>
            ) : null}
          </span>
        );
      })}
    </span>
  );
}
