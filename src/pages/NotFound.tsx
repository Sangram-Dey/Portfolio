import styles from './NotFound.module.css';

const HOME = import.meta.env.BASE_URL;

export function NotFound() {
  return (
    <main className={styles.notFound}>
      <div className={styles.bg} aria-hidden="true">
        <div className={styles.blob} />
      </div>
      <div className={styles.content}>
        <div className={styles.code} aria-hidden="true">404</div>
        <h1 className={styles.title}>Page Not Found</h1>
        <p className={styles.message}>The page you're looking for doesn't exist or has been moved.</p>
        <div className={styles.actions}>
          <a className={styles.primary} href={HOME}>Back to Home</a>
          <a className={styles.secondary} href={`${HOME}#c-contact`}>Contact Me</a>
        </div>
      </div>
    </main>
  );
}
