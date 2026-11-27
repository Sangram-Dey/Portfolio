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
    role: 'MERN Stack Developer',
    duration: 'Dec 2025 — Present',
    location: 'Kolkata, West Bengal',
    type: 'full-time',
    achievements: [
      'Corda: built NestJS and PostgreSQL (TypeORM) services that analyse a site, its niche, Domain Authority, Domain Rating and competitors to recommend SEO growth opportunities.',
      'Corda: built niche-site campaign workflows with automated progress tracking, PayPal subscription billing with plan-based access, and an admin activity dashboard.',
      'Semgrades: built a React, Node.js, MongoDB and SQLite app reporting any domain’s traffic and SEO metrics, with admin and super-admin RBAC.',
      'Vision Compass: built Gemini-powered analysis that turns assessment results into career guidance reports.',
    ],
    technologies: ['NestJS', 'PostgreSQL', 'React', 'Node.js', 'MongoDB', 'PayPal', 'Gemini', 'shadcn/ui'],
  },
  {
    id: 'exp-2',
    company: 'Bitcanny Technology Pvt. Ltd.',
    role: 'Associate Software Engineer',
    duration: 'Sep 2022 — Dec 2025',
    location: 'Kolkata, West Bengal',
    type: 'full-time',
    achievements: [
      'Developed Howzy, a home and pet sitting marketplace with bookings, in-app messaging and reviews, live with real customers.',
      'Developed Activity Time, a booking platform with dynamic scheduling, live with real customers.',
      'Built secure REST APIs with JWT authentication, OTP verification and role-based access control.',
      'Integrated Stripe and OpenPix payment gateways and AWS S3 file storage.',
      'Converted Figma designs into responsive React.js interfaces with Redux state management.',
    ],
    technologies: ['React', 'Redux', 'Node.js', 'Express', 'MongoDB', 'Stripe', 'OpenPix', 'AWS S3'],
  },
];
