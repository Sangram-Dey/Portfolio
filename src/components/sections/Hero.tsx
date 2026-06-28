import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  SiReact,
  SiNodedotjs,
  SiTypescript,
  SiMongodb,
  SiStripe,
  SiOpenai,
  SiDocker,
} from 'react-icons/si';
import { FaAws } from 'react-icons/fa';
import { HiDownload, HiMail } from 'react-icons/hi';
import { FaBriefcase } from 'react-icons/fa';
import { profile, typingRoles } from '../../data/profile';
import { useMouseParallax } from '../../hooks/useMouseParallax';
import { Button } from '../ui/Button';
import { MagneticButton } from '../ui/MagneticButton';
import styles from './Hero.module.css';

const FLOATING_ICONS = [
  { Icon: SiReact, top: '5%', left: '-15%', delay: 0, color: '#61DAFB' },
  { Icon: SiNodedotjs, top: '20%', right: '-12%', delay: 0.5, color: '#339933' },
  { Icon: SiTypescript, bottom: '30%', left: '-18%', delay: 1, color: '#3178C6' },
  { Icon: SiMongodb, bottom: '10%', right: '-15%', delay: 1.5, color: '#47A248' },
  { Icon: FaAws, top: '45%', right: '-20%', delay: 2, color: '#FF9900' },
  { Icon: SiStripe, bottom: '45%', left: '-10%', delay: 2.5, color: '#635BFF' },
  { Icon: SiOpenai, top: '60%', left: '85%', delay: 3, color: '#412991' },
  { Icon: SiDocker, bottom: '55%', right: '80%', delay: 3.5, color: '#2496ED' },
];

export function Hero() {
  const [roleIndex, setRoleIndex] = useState(0);
  const [displayText, setDisplayText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const parallax = useMouseParallax(15);

  useEffect(() => {
    const currentRole = typingRoles[roleIndex];
    const timeout = setTimeout(
      () => {
        if (!isDeleting) {
          if (displayText.length < currentRole.length) {
            setDisplayText(currentRole.slice(0, displayText.length + 1));
          } else {
            setTimeout(() => setIsDeleting(true), 2000);
          }
        } else {
          if (displayText.length > 0) {
            setDisplayText(displayText.slice(0, -1));
          } else {
            setIsDeleting(false);
            setRoleIndex((prev) => (prev + 1) % typingRoles.length);
          }
        }
      },
      isDeleting ? 40 : 80
    );
    return () => clearTimeout(timeout);
  }, [displayText, isDeleting, roleIndex]);

  return (
    <section className={styles.hero} id="hero" aria-label="Introduction">
      <div className={styles.bg} aria-hidden="true">
        <div
          className={`${styles.blob} ${styles.blob1}`}
          style={{ transform: `translate(${parallax.x}px, ${parallax.y}px)` }}
        />
        <div
          className={`${styles.blob} ${styles.blob2}`}
          style={{ transform: `translate(${-parallax.x * 0.5}px, ${-parallax.y * 0.5}px)` }}
        />
        <div
          className={`${styles.blob} ${styles.blob3}`}
          style={{ transform: `translate(${parallax.x * 0.3}px, ${parallax.y * 0.7}px)` }}
        />
      </div>

      <div className="container">
        <div className={styles.grid}>
          <motion.div
            className={styles.content}
            initial={{ opacity: 0, x: -40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className={styles.greeting}>{profile.greeting}</p>
            <h1 className={styles.name}>{profile.name}</h1>
            <div className={styles.role} aria-live="polite">
              <span className={styles.roleText}>{displayText}</span>
              <span className={styles.cursor} aria-hidden="true" />
            </div>
            <p className={styles.tagline}>{profile.tagline}</p>
            <div className={styles.actions}>
              <MagneticButton>
                <Button href={profile.resumePath} variant="primary" icon={<HiDownload />}>
                  Download Resume
                </Button>
              </MagneticButton>
              <MagneticButton>
                <Button href="#contact" variant="secondary" icon={<FaBriefcase />}>
                  Hire Me
                </Button>
              </MagneticButton>
              <MagneticButton>
                <Button href="#contact" variant="ghost" icon={<HiMail />}>
                  Let's Talk
                </Button>
              </MagneticButton>
            </div>
          </motion.div>

          <motion.div
            className={styles.visual}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
            style={{ transform: `translate(${parallax.x * 0.5}px, ${parallax.y * 0.5}px)` }}
          >
            <div className={styles.imageWrapper}>
              <div className={styles.imageRing} aria-hidden="true" />
              <div className={styles.profileImage}>
                <div className={styles.placeholder} aria-label="Profile photo placeholder">
                  SD
                </div>
              </div>
              {FLOATING_ICONS.map(({ Icon, top, left, right, bottom, delay, color }, i) => (
                <motion.div
                  key={i}
                  className={styles.floatingIcon}
                  style={{ top, left, right, bottom, color, animationDelay: `${delay}s` }}
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.5 + delay * 0.2, duration: 0.4 }}
                  aria-hidden="true"
                >
                  <Icon />
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
