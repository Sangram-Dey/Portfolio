import { motion } from 'framer-motion';
import { FaLinkedin, FaMapMarkerAlt } from 'react-icons/fa';
import { HiMail } from 'react-icons/hi';
import { SOCIAL_LINKS } from '../../constants/navigation';
import { profile } from '../../data/profile';
import { fadeInUp } from '../../utils/animations';
import styles from './Contact.module.css';

export function Contact() {
  return (
    <section className={styles.contact} id="contact" aria-labelledby="contact-heading">
      <div className="container">
        <motion.div
          className={styles.wrapper}
          variants={fadeInUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
        >
          <h2 className={styles.heading} id="contact-heading">
            Let's Build Something Great
          </h2>
          <p className={styles.subtitle}>
            Open to full-time roles, contract work, and ambitious product collaborations.
            Reach out — I typically respond within 24 hours.
          </p>

          <motion.a
            href={SOCIAL_LINKS.email}
            className={styles.emailBtn}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <HiMail aria-hidden="true" />
            {profile.email}
          </motion.a>

          <div className={styles.links}>
            {/* <a
              href={SOCIAL_LINKS.whatsapp}
              className={styles.link}
              target="_blank"
              rel="noopener noreferrer"
            >
              <FaWhatsapp className={styles.linkIcon} aria-hidden="true" />
              WhatsApp
            </a> */}
            <a
              href={SOCIAL_LINKS.linkedin}
              className={styles.link}
              target="_blank"
              rel="noopener noreferrer"
            >
              <FaLinkedin className={styles.linkIcon} aria-hidden="true" />
              LinkedIn
            </a>
            {/* <a
              href={SOCIAL_LINKS.github}
              className={styles.link}
              target="_blank"
              rel="noopener noreferrer"
            >
              <FaGithub className={styles.linkIcon} aria-hidden="true" />
              GitHub
            </a> */}
          </div>

          <p className={styles.location}>
            <FaMapMarkerAlt className={styles.locationIcon} aria-hidden="true" />
            {profile.location}
          </p>
        </motion.div>
      </div>
    </section>
  );
}
