import { motion } from 'framer-motion';
import { profile } from '../../data/profile';
import { SectionHeading } from '../ui/SectionHeading';
import { Badge } from '../ui/Badge';
import { fadeInUp, staggerContainer } from '../../utils/animations';
import styles from './About.module.css';

export function About() {
  return (
    <section className={styles.about} id="about" aria-labelledby="about-heading">
      <div className="container">
        <SectionHeading
          label="About Me"
          title="Crafting Digital Experiences"
          subtitle="Passionate about building products that make a difference"
        />

        <div className={styles.grid}>
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-80px' }}
          >
            <motion.p className={styles.story} variants={fadeInUp}>
              {profile.about.story}
            </motion.p>
            <motion.p className={styles.goals} variants={fadeInUp}>
              {profile.about.goals}
            </motion.p>
          </motion.div>

          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-80px' }}
          >
            <motion.div className={styles.stats} variants={fadeInUp}>
              <div className={styles.stat}>
                <div className={styles.statValue}>{profile.yearsExperience}+</div>
                <div className={styles.statLabel}>Years Experience</div>
              </div>
              <div className={styles.stat}>
                <div className={styles.statValue}>{profile.currentCompany}</div>
                <div className={styles.statLabel}>Current Company</div>
              </div>
              <div className={styles.stat}>
                <div className={styles.statValue}>Kolkata</div>
                <div className={styles.statLabel}>Based In</div>
              </div>
              <div className={styles.stat}>
                <div className={styles.statValue}>{profile.education.cgpa}</div>
                <div className={styles.statLabel}>B.Tech CGPA</div>
              </div>
            </motion.div>

            <motion.div variants={fadeInUp}>
              <h3 className={styles.techTitle} id="about-heading">
                Core Technologies
              </h3>
              <div className={styles.techList}>
                {profile.about.technologies.map((tech) => (
                  <Badge key={tech}>{tech}</Badge>
                ))}
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
