import { type ReactNode, type HTMLAttributes } from 'react';
import styles from './Card.module.css';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  className?: string;
  glass?: boolean;
  gradientBorder?: boolean;
}

export function Card({
  children,
  className,
  glass,
  gradientBorder,
  ...props
}: CardProps) {
  return (
    <div
      className={[
        styles.card,
        glass ? styles.glass : '',
        gradientBorder ? styles.gradientBorder : '',
        className ?? '',
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </div>
  );
}
