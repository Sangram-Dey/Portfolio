import { motion } from 'framer-motion';
import styles from './ProgressBar.module.css';

interface ProgressBarProps {
  name: string;
  level: number;
  isActive?: boolean;
}

export function ProgressBar({ name, level, isActive = false }: ProgressBarProps) {
  return (
    <div className={styles.wrapper}>
      <div className={styles.header}>
        <span className={styles.name}>{name}</span>
        <span className={styles.level}>{level}%</span>
      </div>
      <div className={styles.track} role="progressbar" aria-valuenow={level} aria-valuemin={0} aria-valuemax={100} aria-label={`${name} proficiency`}>
        <motion.div
          className={styles.fill}
          initial={{ scaleX: 0 }}
          animate={isActive ? { scaleX: level / 100 } : { scaleX: 0 }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
        />
      </div>
    </div>
  );
}
