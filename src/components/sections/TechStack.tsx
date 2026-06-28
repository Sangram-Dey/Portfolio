import { motion } from 'framer-motion';
import {
  SiReact,
  SiJavascript,
  SiRedux,
  SiNodedotjs,
  SiExpress,
  SiNestjs,
  SiMongodb,
  SiPostgresql,
  SiSupabase,
  SiRedis,
  SiDocker,
  SiGit,
  SiGithub,
  SiStripe,
  SiPaypal,
  SiOpenai,
} from 'react-icons/si';
import { FaAws } from 'react-icons/fa';
import { techStack } from '../../data/content';
import { SectionHeading } from '../ui/SectionHeading';
import { staggerContainer, scaleIn } from '../../utils/animations';
import styles from './TechStack.module.css';

const ICON_MAP: Record<string, React.ReactNode> = {
  react: <SiReact color="#61DAFB" />,
  javascript: <SiJavascript color="#F7DF1E" />,
  redux: <SiRedux color="#764ABC" />,
  nodejs: <SiNodedotjs color="#339933" />,
  express: <SiExpress color="#ffffff" />,
  nestjs: <SiNestjs color="#E0234E" />,
  mongodb: <SiMongodb color="#47A248" />,
  postgresql: <SiPostgresql color="#4169E1" />,
  supabase: <SiSupabase color="#3FCF8E" />,
  redis: <SiRedis color="#DC382D" />,
  docker: <SiDocker color="#2496ED" />,
  aws: <FaAws color="#FF9900" />,
  git: <SiGit color="#F05032" />,
  github: <SiGithub color="#ffffff" />,
  stripe: <SiStripe color="#635BFF" />,
  paypal: <SiPaypal color="#00457C" />,
  openai: <SiOpenai color="#412991" />,
};

export function TechStack() {
  return (
    <section className={styles.stack} id="stack" aria-labelledby="stack-heading">
      <div className="container">
        <SectionHeading
          label="Tech Stack"
          title="Technologies I Work With"
          subtitle="Tools and frameworks powering production applications"
        />

        <motion.div
          className={styles.cloud}
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
        >
          {techStack.map((tech) => (
            <motion.div
              key={tech.name}
              className={styles.techItem}
              variants={scaleIn}
              whileHover={{ y: -8 }}
            >
              <span className={styles.icon}>{ICON_MAP[tech.icon]}</span>
              <span className={styles.name}>{tech.name}</span>
              <span className={styles.category}>{tech.category}</span>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
