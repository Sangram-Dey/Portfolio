import { motion } from 'framer-motion';
import {
  FaClock,
  FaCode,
  FaProjectDiagram,
  FaBuilding,
  FaCreditCard,
  FaRobot,
} from 'react-icons/fa';
import { achievements } from '../../data/content';
import { SectionHeading } from '../ui/SectionHeading';
import { Counter } from '../ui/Counter';
import { useInView } from '../../hooks/useInView';
import { fadeInUp, staggerContainer } from '../../utils/animations';
import styles from './Achievements.module.css';

const ICON_MAP: Record<string, React.ReactNode> = {
  experience: <FaClock />,
  api: <FaCode />,
  projects: <FaProjectDiagram />,
  enterprise: <FaBuilding />,
  payments: <FaCreditCard />,
  ai: <FaRobot />,
};

export function Achievements() {
  const { ref, isInView } = useInView<HTMLDivElement>({ threshold: 0.3 });

  return (
    <section className={styles.achievements} id="achievements" aria-labelledby="achievements-heading">
      <div className="container" ref={ref}>
        <SectionHeading
          label="Achievements"
          title="Impact by Numbers"
          subtitle="Measurable results from years of dedicated engineering"
        />

        <motion.div
          className={styles.grid}
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
        >
          {achievements.map((item) => (
            <motion.div key={item.id} variants={fadeInUp}>
              <Counter
                value={item.value}
                suffix={item.suffix}
                label={item.label}
                icon={ICON_MAP[item.icon]}
                isActive={isInView}
              />
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
