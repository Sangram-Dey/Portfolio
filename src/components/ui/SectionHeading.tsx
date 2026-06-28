import { motion } from 'framer-motion';
import { fadeInUp } from '../../utils/animations';
import styles from './SectionHeading.module.css';

interface SectionHeadingProps {
  label: string;
  title: string;
  subtitle?: string;
  align?: 'center' | 'left';
}

export function SectionHeading({ label, title, subtitle, align = 'center' }: SectionHeadingProps) {
  return (
    <motion.div
      className={`${styles.wrapper} ${align === 'left' ? styles.left : ''}`}
      variants={fadeInUp}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-80px' }}
    >
      <span className={styles.label}>{label}</span>
      <h2 className={styles.title}>{title}</h2>
      {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
    </motion.div>
  );
}
