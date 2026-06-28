import { motion } from 'framer-motion';
import {
  FaPaintBrush,
  FaServer,
  FaDatabase,
  FaCloud,
  FaRobot,
  FaCreditCard,
  FaTools,
} from 'react-icons/fa';
import { skillCategories } from '../../data/skills';
import { SectionHeading } from '../ui/SectionHeading';
import { Card } from '../ui/Card';
import { ProgressBar } from '../ui/ProgressBar';
import { useInView } from '../../hooks/useInView';
import { fadeInUp, staggerContainer } from '../../utils/animations';
import styles from './CoreSkills.module.css';

const ICON_MAP: Record<string, React.ReactNode> = {
  frontend: <FaPaintBrush />,
  backend: <FaServer />,
  database: <FaDatabase />,
  cloud: <FaCloud />,
  ai: <FaRobot />,
  payments: <FaCreditCard />,
  tools: <FaTools />,
};

function SkillCard({ category }: { category: (typeof skillCategories)[0] }) {
  const { ref, isInView } = useInView<HTMLDivElement>({ threshold: 0.2 });

  return (
    <motion.div variants={fadeInUp} ref={ref}>
      <Card className={styles.categoryCard} gradientBorder>
        <div className={styles.categoryHeader}>
          <div className={styles.categoryIcon}>{ICON_MAP[category.icon]}</div>
          <h3 className={styles.categoryTitle}>{category.title}</h3>
        </div>
        {category.skills.map((skill) => (
          <ProgressBar key={skill.name} name={skill.name} level={skill.level} isActive={isInView} />
        ))}
      </Card>
    </motion.div>
  );
}

export function CoreSkills() {
  return (
    <section className={styles.skills} id="skills" aria-labelledby="skills-heading">
      <div className="container">
        <SectionHeading
          label="Core Skills"
          title="Technical Expertise"
          subtitle="Proficiency across the full development stack"
        />

        <motion.div
          className={styles.grid}
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
        >
          {skillCategories.map((category) => (
            <SkillCard key={category.id} category={category} />
          ))}
        </motion.div>
      </div>
    </section>
  );
}
