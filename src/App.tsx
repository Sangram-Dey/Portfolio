import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { ScrollProgress } from './components/layout/ScrollProgress';
import { BackToTop } from './components/layout/BackToTop';
import { CursorGlow } from './components/layout/CursorGlow';
import { Particles } from './components/layout/Particles';
import { LoadingScreen } from './components/layout/LoadingScreen';
import { ScrollProvider } from './context/ScrollContext';
import { Home } from './pages/Home';
import { Journey } from './pages/Journey';
import { NotFound } from './pages/NotFound';

function Classic() {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 1800);
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      <AnimatePresence mode="wait">
        {isLoading && <LoadingScreen isLoading={isLoading} key="loader" />}
      </AnimatePresence>

      {!isLoading && (
        <>
          <ScrollProgress />
          <CursorGlow />
          <Particles />
          <Navbar />
          <main id="main-content">
            <Home />
          </main>
          <Footer />
          <BackToTop />
        </>
      )}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter basename="/Portfolio">
      <Routes>
        <Route path="/" element={<Journey />} />
        <Route
          path="/classic"
          element={
            <ScrollProvider>
              <Classic />
            </ScrollProvider>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}
