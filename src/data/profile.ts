import { asset } from '../lib/asset';

export const profile = {
  name: 'Sangram Dey',
  title: 'Full Stack Developer',
  tagline:
    'Shipping production SaaS and marketplace apps with React, Node.js and Next.js, with secure APIs, subscription billing and LLM features like AI reports and RAG search.',
  greeting: "Hi, I'm",
  yearsExperience: 3,
  currentCompany: 'Viacon',
  currentRole: 'Full Stack Developer',
  location: 'Kolkata, West Bengal',
  email: 'sangram.official04@gmail.com',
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
      'I use AI-assisted development (Cursor, Claude) to spend my time on system logic, data flow and business rules. Currently learning Docker and AWS.',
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
] as const;

export const typingRoles = [
  'Full Stack Developer',
  'MERN Stack Developer',
  'Front-End Developer',
  'Backend Developer',
] as const;
