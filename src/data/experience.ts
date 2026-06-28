export interface ExperienceItem {
  id: string;
  company: string;
  role: string;
  duration: string;
  location: string;
  type: 'full-time' | 'contract' | 'freelance';
  achievements: string[];
  technologies: string[];
}

export const experiences: ExperienceItem[] = [
  {
    id: 'exp-1',
    company: 'Viacon',
    role: 'Full Stack Developer',
    duration: 'Dec 2025 — Present',
    location: 'Kolkata, West Bengal',
    type: 'full-time',
    achievements: [
      'Designed a reusable e-commerce backend architecture using Node.js and MongoDB for modular product catalogs.',
      'Integrated OpenAI APIs to automate business reporting and data analysis workflows.',
      'Optimized REST APIs through backend refactoring and query optimization for improved response times.',
      'Collaborated with frontend teams to design scalable API contracts and JSON schemas.',
    ],
    technologies: ['React', 'Node.js', 'MongoDB', 'Express', 'OpenAI', 'REST APIs'],
  },
  {
    id: 'exp-2',
    company: 'Bitcanny Technology Pvt. Ltd.',
    role: 'Associate Software Engineer',
    duration: 'Sep 2022 — Dec 2025',
    location: 'Kolkata, West Bengal',
    type: 'full-time',
    achievements: [
      'Developed responsive React.js applications using reusable component architecture.',
      'Built secure REST APIs with JWT, OTP authentication, and role-based access control (RBAC).',
      'Integrated Stripe and OpenPix payment gateways for production checkout flows.',
      'Implemented AWS S3 file upload with image optimization for media-heavy applications.',
      'Converted Figma designs into responsive, production-ready interfaces.',
      'Improved application performance using Redux state management and frontend optimization.',
    ],
    technologies: ['React', 'Redux', 'Node.js', 'Express', 'MongoDB', 'Stripe', 'OpenPix', 'AWS S3'],
  },
];
