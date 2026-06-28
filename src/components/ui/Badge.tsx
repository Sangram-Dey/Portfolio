import styles from './Badge.module.css';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'cyan' | 'success' | 'muted';
}

export function Badge({ children, variant = 'default' }: BadgeProps) {
  return (
    <span className={`${styles.badge} ${variant !== 'default' ? styles[variant] : ''}`}>
      {children}
    </span>
  );
}
