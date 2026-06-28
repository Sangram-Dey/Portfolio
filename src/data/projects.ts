export interface Project {
  id: string;
  name: string;
  tagline: string;
  description: string;
  features: string[];
  techStack: string[];
  githubUrl: string;
  liveUrl: string;
  gradient: string;
}

export const projects: Project[] = [
  {
    id: 'howzy',
    name: 'Howzy',
    tagline: 'Pet Sitting Marketplace',
    description:
      'A full-featured pet sitting marketplace connecting pet owners with trusted sitters. Built end-to-end with booking workflows, in-app messaging, and a review system to ensure quality and trust across the platform.',
    features: [
      'Pet sitter discovery with profiles, ratings, and availability',
      'End-to-end booking workflows with status tracking',
      'In-app messaging between owners and sitters',
      'Review and rating system for service quality',
      'RESTful API architecture with MongoDB data modeling',
    ],
    techStack: ['React', 'Node.js', 'Express', 'MongoDB', 'JWT', 'REST APIs'],
    githubUrl: 'https://github.com/sangramdey/howzy',
    liveUrl: 'https://howzy.app',
    gradient: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
  },
  {
    id: 'activity-time',
    name: 'Activity Time',
    tagline: 'Dynamic Booking Platform',
    description:
      'A booking platform designed for activity-based services with intelligent scheduling logic. Handles dynamic time slots, capacity management, and overbooking prevention to keep operations reliable at scale.',
    features: [
      'Dynamic scheduling with real-time slot availability',
      'Overbooking prevention with capacity-aware logic',
      'Booking management dashboard for administrators',
      'Automated confirmation and status updates',
      'Scalable REST API backend for booking operations',
    ],
    techStack: ['React', 'Node.js', 'Express', 'MongoDB', 'REST APIs'],
    githubUrl: 'https://github.com/sangramdey/activity-time',
    liveUrl: 'https://activitytime.io',
    gradient: 'linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%)',
  },
  {
    id: 'adventurely',
    name: 'Adventurely',
    tagline: 'Hotel Reservation System',
    description:
      'A hotel reservation backend built for reliable booking operations, payment processing, and media management. Integrates Stripe for secure payments and AWS S3 for optimized image hosting of property listings.',
    features: [
      'Hotel search, availability, and reservation management',
      'Stripe payment integration for secure checkout',
      'AWS S3 image hosting with upload optimization',
      'Admin tools for inventory and booking oversight',
      'RESTful API design for frontend consumption',
    ],
    techStack: ['Node.js', 'Express', 'MongoDB', 'Stripe', 'AWS S3', 'REST APIs'],
    githubUrl: 'https://github.com/sangramdey/adventurely',
    liveUrl: 'https://adventurely.com',
    gradient: 'linear-gradient(135deg, #10b981 0%, #06b6d4 100%)',
  },
  {
    id: 'vision-compass',
    name: 'Vision Compass',
    tagline: 'AI-Powered Career Guidance',
    description:
      'An AI-powered career guidance platform that helps users explore career paths, receive personalized recommendations, and plan professional growth using OpenAI APIs for intelligent, context-aware responses.',
    features: [
      'AI-driven career path recommendations via OpenAI',
      'Personalized guidance based on user profile and goals',
      'Interactive career exploration workflows',
      'Structured prompts for consistent AI output quality',
      'Full-stack architecture with React and Node.js',
    ],
    techStack: ['React', 'Node.js', 'Express', 'OpenAI API', 'MongoDB', 'REST APIs'],
    githubUrl: 'https://github.com/sangramdey/vision-compass',
    liveUrl: 'https://visioncompass.app',
    gradient: 'linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)',
  },
];
