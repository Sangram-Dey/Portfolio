import { Hero } from '../components/sections/Hero';
import { About } from '../components/sections/About';
import { CoreSkills } from '../components/sections/CoreSkills';
import { Experience } from '../components/sections/Experience';
import { Projects } from '../components/sections/Projects';
import { TechStack } from '../components/sections/TechStack';
import { Achievements } from '../components/sections/Achievements';
import { Services } from '../components/sections/Services';
import { Contact } from '../components/sections/Contact';

export function Home() {
  return (
    <>
      <Hero />
      <About />
      <CoreSkills />
      <Experience />
      <Projects />
      <TechStack />
      <Achievements />
      <Services />
      <Contact />
    </>
  );
}
