import { type ReactNode } from 'react';
import { useCounterAnimation } from '../../hooks/useCounterAnimation';
import styles from './Counter.module.css';

interface CounterProps {
  value: number;
  suffix?: string;
  label: string;
  icon?: ReactNode;
  isActive?: boolean;
}

export function Counter({ value, suffix = '', label, icon, isActive = false }: CounterProps) {
  const count = useCounterAnimation(value, 2000, isActive);

  return (
    <div className={styles.counter}>
      {icon && <div className={styles.iconWrap}>{icon}</div>}
      <div className={styles.value} aria-live="polite">
        {count}
        {suffix}
      </div>
      <div className={styles.label}>{label}</div>
    </div>
  );
}
