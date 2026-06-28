import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HiChevronDown, HiChevronUp } from 'react-icons/hi';
import { experiences } from '../../data/experience';
import { SectionHeading } from '../ui/SectionHeading';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { fadeInUp } from '../../utils/animations';
import styles from './Experience.module.css';

export function Experience() {
  const [expandedId, setExpandedId] = useState<string | null>(experiences[0]?.id ?? null);

  return (
    <section className={styles.experience} id="experience" aria-labelledby="experience-heading">
      <div className="container">
        <SectionHeading
          label="Experience"
          title="Professional Journey"
          subtitle="Building impactful products across startups and enterprise"
        />

        <div className={styles.timeline}>
          {experiences.map((exp, index) => {
            const isExpanded = expandedId === exp.id;
            return (
              <motion.div
                key={exp.id}
                className={styles.item}
                variants={fadeInUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: '-40px' }}
                transition={{ delay: index * 0.1 }}
              >
                <div className={styles.dot} aria-hidden="true" />
                <Card
                  className={`${styles.card} ${!isExpanded ? styles.collapsed : ''}`}
                  onClick={() => setExpandedId(isExpanded ? null : exp.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e: React.KeyboardEvent) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setExpandedId(isExpanded ? null : exp.id);
                    }
                  }}
                  aria-expanded={isExpanded}
                >
                  <div className={styles.header}>
                    <div>
                      <h3 className={styles.role}>{exp.role}</h3>
                      <p className={styles.company}>{exp.company}</p>
                    </div>
                    <span className={styles.type}>{exp.type}</span>
                  </div>
                  <div className={styles.meta}>
                    <span>{exp.duration}</span>
                    <span>·</span>
                    <span>{exp.location}</span>
                  </div>

                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                      >
                        <ul className={styles.achievements}>
                          {exp.achievements.map((achievement, i) => (
                            <li key={i} className={styles.achievement}>
                              {achievement}
                            </li>
                          ))}
                        </ul>
                        <div className={styles.techStack}>
                          {exp.technologies.map((tech) => (
                            <Badge key={tech} variant="muted">
                              {tech}
                            </Badge>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <span className={styles.expandBtn} aria-hidden="true">
                    {isExpanded ? (
                      <>
                        Show less <HiChevronUp />
                      </>
                    ) : (
                      <>
                        Show achievements <HiChevronDown />
                      </>
                    )}
                  </span>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
