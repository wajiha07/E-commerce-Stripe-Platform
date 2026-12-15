import { Icon } from './Icon';

export function QuantityStepper({
  value,
  min = 1,
  max = 99,
  onChange,
  disabled,
  size = 'md',
}: {
  value: number;
  min?: number;
  max?: number;
  onChange: (n: number) => void;
  disabled?: boolean;
  size?: 'sm' | 'md';
}) {
  const clamp = (n: number) => Math.min(Math.max(n, min), Math.max(max, min));
  return (
    <div className={`qty qty--${size}`} role="group" aria-label="Quantity">
      <button
        type="button"
        onClick={() => onChange(clamp(value - 1))}
        disabled={disabled || value <= min}
        aria-label="Decrease quantity"
      >
        <Icon name="minus" size={14} />
      </button>
      <span aria-live="polite">{value}</span>
      <button
        type="button"
        onClick={() => onChange(clamp(value + 1))}
        disabled={disabled || value >= max}
        aria-label="Increase quantity"
      >
        <Icon name="plus" size={14} />
      </button>
    </div>
  );
}
