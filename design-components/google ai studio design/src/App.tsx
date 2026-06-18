import { useState } from 'react';
import { Landing } from './components/Landing';
import { Auth } from './components/Auth';
import { Pricing } from './components/Pricing';
import { AnimatePresence, motion } from 'motion/react';

export default function App() {
  const [currentView, setCurrentView] = useState<'landing' | 'auth' | 'pricing'>('landing');

  return (
    <AnimatePresence mode="wait">
      {currentView === 'landing' && (
        <motion.div
          key="landing"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
        >
          <Landing 
            onNavigateToAuth={() => setCurrentView('auth')} 
            onNavigateToPricing={() => setCurrentView('pricing')}
          />
        </motion.div>
      )}
      {currentView === 'pricing' && (
        <motion.div
          key="pricing"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
        >
          <Pricing 
            onBack={() => setCurrentView('landing')} 
            onNavigateToAuth={() => setCurrentView('auth')} 
          />
        </motion.div>
      )}
      {currentView === 'auth' && (
        <motion.div
          key="auth"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
        >
          <Auth onBack={() => setCurrentView('landing')} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

