export const SITE_URL = 'https://sangram-dey.github.io/Portfolio/';

export const SEO = {
  title: 'Sangram Dey — Full Stack Engineer (MERN · AI)',
  description:
    'Full Stack Developer with 3+ years building scalable web applications using React.js, Node.js, Express, MongoDB, PostgreSQL, and REST APIs. Enterprise SaaS, Stripe, PayPal, OpenPix, AWS S3 & OpenAI.',
  keywords: [
    'Full Stack Developer',
    'MERN Stack Developer',
    'React Developer',
    'Node.js',
    'MongoDB',
    'PostgreSQL',
    'Stripe',
    'OpenPix',
    'OpenAI',
    'AWS S3',
    'Sangram Dey',
    'Kolkata',
  ],
  author: 'Sangram Dey',
  ogImage: '/og-image.png',
  twitterHandle: '@sangramdey',
} as const;

export const structuredData = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: 'Sangram Dey',
  jobTitle: 'Full Stack Engineer',
  url: SITE_URL,
  email: 'sangrambktpc17@gmail.com',
  sameAs: [
    'https://linkedin.com/in/sangram-dey-8a193a238',
    'https://github.com/Sangram-Dey',
  ],
  knowsAbout: [
    'React.js',
    'Node.js',
    'Express.js',
    'NestJS',
    'MongoDB',
    'PostgreSQL',
    'Supabase',
    'AWS S3',
    'Stripe',
    'PayPal',
    'OpenPix',
    'OpenAI',
    'Redis',
    'Docker',
    'REST APIs',
  ],
  description: SEO.description,
};
