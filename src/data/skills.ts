export interface SkillCategory {
  id: string;
  title: string;
  icon: string;
  skills: { name: string; level: number }[];
}

export const skillCategories: SkillCategory[] = [
  {
    id: 'frontend',
    title: 'Frontend',
    icon: 'frontend',
    skills: [
      { name: 'React.js', level: 92 },
      { name: 'Next.js', level: 82 },
      { name: 'Redux', level: 88 },
      { name: 'TanStack Query', level: 84 },
      { name: 'Tailwind & shadcn/ui', level: 86 },
      { name: 'JavaScript (ES6+)', level: 90 },
      { name: 'HTML5 & CSS3', level: 88 },
    ],
  },
  {
    id: 'backend',
    title: 'Backend',
    icon: 'backend',
    skills: [
      { name: 'Node.js', level: 92 },
      { name: 'Express.js', level: 90 },
      { name: 'NestJS', level: 65 },
      { name: 'Strapi', level: 75 },
      { name: 'REST APIs', level: 92 },
      { name: 'JWT & OTP Auth', level: 88 },
      { name: 'RBAC & Clerk', level: 85 },
      { name: 'Mongoose & Zod', level: 86 },
    ],
  },
  {
    id: 'database',
    title: 'Database',
    icon: 'database',
    skills: [
      { name: 'MongoDB', level: 90 },
      { name: 'PostgreSQL', level: 72 },
      { name: 'SQLite & Supabase', level: 74 },
      { name: 'Pinecone (vectors)', level: 76 },
      { name: 'Database Design', level: 85 },
      { name: 'Query Optimization', level: 82 },
    ],
  },
  {
    id: 'cloud',
    title: 'Cloud & DevOps',
    icon: 'cloud',
    skills: [
      { name: 'AWS S3', level: 85 },
      { name: 'Docker (learning)', level: 40 },
      { name: 'Redis', level: 62 },
      { name: 'CI/CD', level: 65 },
      { name: 'Image Optimization', level: 80 },
      { name: 'Deployment', level: 78 },
    ],
  },
  {
    id: 'ai',
    title: 'AI',
    icon: 'ai',
    skills: [
      { name: 'Gemini & OpenAI APIs', level: 86 },
      { name: 'LangChain', level: 78 },
      { name: 'RAG & Embeddings', level: 80 },
      { name: 'Structured Output', level: 82 },
      { name: 'Prompt Design', level: 82 },
    ],
  },
  {
    id: 'payments',
    title: 'Payments',
    icon: 'payments',
    skills: [
      { name: 'Stripe', level: 88 },
      { name: 'PayPal Subscriptions', level: 82 },
      { name: 'OpenPix', level: 82 },
      { name: 'Payment Gateway Integration', level: 85 },
      { name: 'Secure Checkout Flows', level: 83 },
    ],
  },
  {
    id: 'tools',
    title: 'Tools',
    icon: 'tools',
    skills: [
      { name: 'Git & GitHub', level: 92 },
      { name: 'Postman', level: 90 },
      { name: 'VS Code', level: 95 },
      { name: 'Figma to Code', level: 85 },
      { name: 'NPM', level: 90 },
      { name: 'Yarn', level: 40 },
    ],
  },
];
