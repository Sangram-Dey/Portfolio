import { motion } from 'framer-motion';
import {
  FaLayerGroup,
  FaServer,
  FaReact,
  FaRobot,
  FaCreditCard,
  FaCloudUploadAlt,
} from 'react-icons/fa';
import { services } from '../../data/content';
import { SectionHeading } from '../ui/SectionHeading';
import { Card } from '../ui/Card';
import { fadeInUp, staggerContainer } from '../../utils/animations';
import styles from './Services.module.css';

const ICON_MAP: Record<string, React.ReactNode> = {
  fullstack: <FaLayerGroup />,
  backend: <FaServer />,
  react: <FaReact />,
  ai: <FaRobot />,
  payments: <FaCreditCard />,
  cloud: <FaCloudUploadAlt />,
};

export function Services() {
  return (
    <section className={styles.services} id="services" aria-labelledby="services-heading">
      <div className="container">
        <SectionHeading
          label="Services"
          title="What I Can Build For You"
          subtitle="End-to-end development services for ambitious products"
        />

        <motion.div
          className={styles.grid}
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
        >
          {services.map((service) => (
            <motion.div key={service.id} variants={fadeInUp}>
              <Card className={styles.serviceCard} glass>
                <div className={styles.iconWrap}>{ICON_MAP[service.icon]}</div>
                <h3 className={styles.title}>{service.title}</h3>
                <p className={styles.description}>{service.description}</p>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
