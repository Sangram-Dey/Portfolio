import { motion } from 'framer-motion';
import styles from './LoadingScreen.module.css';

interface LoadingScreenProps {
  isLoading: boolean;
}

export function LoadingScreen({ isLoading }: LoadingScreenProps) {
  if (!isLoading) return null;

  return (
    <motion.div
      className={styles.screen}
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      role="status"
      aria-label="Loading portfolio"
    >
      <div className={styles.logo}>SD</div>
      <div className={styles.loader} aria-hidden="true" />
      <span className={styles.text}>Loading</span>
    </motion.div>
  );
}
