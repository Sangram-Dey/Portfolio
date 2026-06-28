export interface TechItem {
  name: string;
  icon: string;
  category: string;
}

export const techStack: TechItem[] = [
  { name: 'React', icon: 'react', category: 'Frontend' },
  { name: 'Redux', icon: 'redux', category: 'State' },
  { name: 'JavaScript', icon: 'javascript', category: 'Language' },
  { name: 'Node.js', icon: 'nodejs', category: 'Backend' },
  { name: 'Express', icon: 'express', category: 'Backend' },
  { name: 'NestJS', icon: 'nestjs', category: 'Backend' },
  { name: 'MongoDB', icon: 'mongodb', category: 'Database' },
  { name: 'PostgreSQL', icon: 'postgresql', category: 'Database' },
  { name: 'Supabase', icon: 'supabase', category: 'Database' },
  { name: 'Redis', icon: 'redis', category: 'DevOps' },
  { name: 'Docker', icon: 'docker', category: 'DevOps' },
  { name: 'AWS S3', icon: 'aws', category: 'Cloud' },
  { name: 'Git', icon: 'git', category: 'Tools' },
  { name: 'GitHub', icon: 'github', category: 'Tools' },
  { name: 'Stripe', icon: 'stripe', category: 'Payments' },
  { name: 'PayPal', icon: 'paypal', category: 'Payments' },
  { name: 'OpenAI', icon: 'openai', category: 'AI' },
];

export interface Achievement {
  id: string;
  value: number;
  suffix: string;
  label: string;
  icon: string;
}

export const achievements: Achievement[] = [
  { id: 'exp', value: 3, suffix: '+', label: 'Years Experience', icon: 'experience' },
  { id: 'projects', value: 8, suffix: '+', label: 'Featured Projects', icon: 'projects' },
  { id: 'payments', value: 3, suffix: '', label: 'Payment Gateways', icon: 'payments' },
  { id: 'enterprise', value: 2, suffix: '', label: 'Companies Worked', icon: 'enterprise' },
  { id: 'apis', value: 100, suffix: '+', label: 'REST APIs Built', icon: 'api' },
  { id: 'ai', value: 3, suffix: '+', label: 'AI Integrations', icon: 'ai' },
];

export interface Service {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export const services: Service[] = [
  {
    id: 'fullstack',
    title: 'Full Stack Development',
    description:
      'End-to-end MERN stack applications — from MongoDB schema design and Express APIs to polished React interfaces.',
    icon: 'fullstack',
  },
  {
    id: 'backend',
    title: 'Backend APIs',
    description:
      'Secure REST APIs with JWT, OTP authentication, RBAC, and optimized query performance on Node.js and Express.',
    icon: 'backend',
  },
  {
    id: 'react',
    title: 'React Applications',
    description:
      'Responsive React.js apps with reusable components, Redux state management, and Figma-to-production UI implementation.',
    icon: 'react',
  },
  {
    id: 'ai',
    title: 'AI Integration',
    description:
      'OpenAI-powered automation for business reporting, career guidance, and intelligent data analysis workflows.',
    icon: 'ai',
  },
  {
    id: 'payments',
    title: 'Payment Gateway Integration',
    description:
      'Stripe, PayPal, and OpenPix integrations with secure checkout flows and production-ready payment handling.',
    icon: 'payments',
  },
  {
    id: 'cloud',
    title: 'Cloud & File Storage',
    description:
      'AWS S3 file upload with image optimization, plus Docker, Redis, and CI/CD pipeline setup.',
    icon: 'cloud',
  },
];
