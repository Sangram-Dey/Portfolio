import { FaGithub, FaLinkedin, FaEnvelope } from 'react-icons/fa';
import { SOCIAL_LINKS } from '../../constants/navigation';
import styles from './Footer.module.css';

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className={styles.footer} role="contentinfo">
      <div className={`container ${styles.inner}`}>
        <span className={styles.logo}>SD</span>
        <p className={styles.tagline}>
          Full Stack Developer building scalable products with modern technologies.
        </p>
        <div className={styles.socials}>
          <a
            href={SOCIAL_LINKS.github}
            className={styles.socialLink}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub profile"
          >
            <FaGithub />
          </a>
          <a
            href={SOCIAL_LINKS.linkedin}
            className={styles.socialLink}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn profile"
          >
            <FaLinkedin />
          </a>
          <a href={SOCIAL_LINKS.email} className={styles.socialLink} aria-label="Send email">
            <FaEnvelope />
          </a>
        </div>
        <p className={styles.copyright}>
          &copy; {year} Sangram Dey. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
