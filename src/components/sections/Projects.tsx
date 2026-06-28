import { useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { projects } from '../../data/projects';
import { SectionHeading } from '../ui/SectionHeading';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { fadeInUp, staggerContainer } from '../../utils/animations';
import styles from './Projects.module.css';

function ProjectCard({ project }: { project: (typeof projects)[0] }) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const rotateX = useSpring(useTransform(y, [-0.5, 0.5], [8, -8]), { stiffness: 300, damping: 30 });
  const rotateY = useSpring(useTransform(x, [-0.5, 0.5], [-8, 8]), { stiffness: 300, damping: 30 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    x.set((e.clientX - rect.left) / rect.width - 0.5);
    y.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      variants={fadeInUp}
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ rotateX, rotateY, transformPerspective: 1000 }}
    >
      <Card className={styles.projectCard} gradientBorder>
        <div className={styles.imageArea} style={{ background: project.gradient }}>
          <span className={styles.imagePlaceholder}>{project.name.charAt(0)}</span>
          <div className={styles.overlay} aria-hidden="true" />
        </div>
        <div className={styles.body}>
          <p className={styles.tagline}>{project.tagline}</p>
          <h3 className={styles.name}>{project.name}</h3>
          <p className={styles.description}>{project.description}</p>
          <div className={styles.features}>
            <h4 className={styles.featuresTitle}>Key Features</h4>
            <ul className={styles.featureList}>
              {project.features.slice(0, 3).map((feature) => (
                <li key={feature} className={styles.feature}>
                  {feature}
                </li>
              ))}
            </ul>
          </div>
          <div className={styles.techStack}>
            {project.techStack.map((tech) => (
              <Badge key={tech} variant="cyan">
                {tech}
              </Badge>
            ))}
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

export function Projects() {
  return (
    <section className={styles.projects} id="projects" aria-labelledby="projects-heading">
      <div className="container">
        <SectionHeading
          label="Projects"
          title="Featured Work"
          subtitle="Production applications built with modern technologies"
        />

        <motion.div
          className={styles.grid}
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
        >
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </motion.div>
      </div>
    </section>
  );
}
