import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import styles from './NotFound.module.css';

export function NotFound() {
  return (
    <main className={styles.notFound}>
      <div className={styles.bg} aria-hidden="true">
        <div className={styles.blob} />
      </div>
      <motion.div
        className={styles.content}
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <div className={styles.code} aria-hidden="true">
          404
        </div>
        <h1 className={styles.title}>Page Not Found</h1>
        <p className={styles.message}>
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className={styles.actions}>
          <Link to="/">
            <Button variant="primary">Back to Home</Button>
          </Link>
          <Link to="/#contact">
            <Button variant="secondary">Contact Me</Button>
          </Link>
        </div>
      </motion.div>
    </main>
  );
}
