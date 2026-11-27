import { asset } from '../utils/asset';

export const profile = {
  name: 'Sangram Dey',
  title: 'Full Stack Engineer (MERN)',
  tagline:
    'Shipping production SaaS and marketplace apps on the MERN stack, with secure APIs, subscription billing and LLM features like AI reports and RAG search.',
  greeting: "Hi, I'm",
  yearsExperience: 3,
  currentCompany: 'Viacon',
  currentRole: 'MERN Stack Developer',
  location: 'Kolkata, West Bengal',
  phone: '7908915140',
  email: 'sangrambktpc17@gmail.com',
  resumePath: asset('resume.pdf'),
  education: {
    degree: 'B.Tech in Computer Science & Engineering',
    university: 'Sister Nivedita University',
    duration: '2019 — 2023',
    cgpa: '8.7 / 10',
  },
  about: {
    story:
      'Full Stack Engineer with 3+ years delivering production SaaS and marketplace apps on the MERN stack. I build secure REST APIs, RBAC, subscription billing and payment integrations, plus LLM features such as AI-generated reports and RAG search with Gemini and OpenAI.',
    goals:
      'I use AI-assisted development (Cursor, Claude) to spend my time on system logic, data flow and business rules. Currently learning Redis, Docker, CI/CD and System Design.',
    competencies: [
      'Full Stack Development',
      'REST API Development',
      'Authentication & Authorization',
      'Payment Gateway Integration',
      'Database Design',
      'AI Integration',
      'Performance Optimization',
      'Responsive UI Development',
    ],
    technologies: [
      'React.js',
      'Node.js',
      'Express.js',
      'MongoDB',
      'Stripe',
      'javascript',
      'CSS',
      'HTML'
     
      
    ],
  },
} as const;

export const heroTechIcons = [
  'React',
  'Node.js',
  'MongoDB',
  'Express',
  'Stripe',
  'OpenAI',
  'AWS',
  'PostgreSQL',
] as const;

export const typingRoles = [
  'Full Stack Developer',
  'MERN Stack Developer',
  'Front-End Developer',
  'Backend Developer',
] as const;
