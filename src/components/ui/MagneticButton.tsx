import { type ReactNode } from 'react';
import { useMagnetic } from '../../hooks/useMagnetic';
import styles from './MagneticButton.module.css';

interface MagneticButtonProps {
  children: ReactNode;
  className?: string;
  strength?: number;
}

export function MagneticButton({ children, className, strength = 0.25 }: MagneticButtonProps) {
  const { ref, handleMouseMove, handleMouseLeave } = useMagnetic(strength);

  return (
    <div
      ref={ref}
      className={`${styles.magnetic} ${className ?? ''}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {children}
    </div>
  );
}
