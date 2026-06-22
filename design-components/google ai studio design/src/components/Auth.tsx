import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, ArrowLeft } from 'lucide-react';
import { useState } from 'react';

type AuthState = 'login' | 'register' | 'recovery';

interface AuthProps {
  onBack: () => void;
}

export function Auth({ onBack }: AuthProps) {
  const [view, setView] = useState<AuthState>('login');

  return (
    <div className="min-h-screen w-full bg-[#0A0A0A] flex flex-col items-center justify-center lg:flex-row overflow-hidden relative">
      {/* BACKGROUND KATMANI */}
      <div className="fixed inset-0 z-0 pointer-events-none opacity-20 hidden lg:block">
        <div className="absolute top-1/2 left-1/4 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-linear-to-tr from-[#FF2800] to-transparent blur-[120px] mix-blend-screen opacity-20"></div>
        <div className="absolute top-1/4 left-1/4 w-[300px] h-[300px] border border-white/5 rounded-full"></div>
      </div>
      <div className="fixed inset-0 z-0 pointer-events-none bg-noise mix-blend-overlay opacity-30"></div>

      {/* SOL: Negatif Alan / Gelecekteki 3D Canvas */}
      <div className="hidden lg:flex w-1/2 min-h-screen relative z-10 items-center justify-center flex-col p-12 border-r border-white/5">
        <div className="flex flex-col items-start w-full max-w-md gap-4">
           {/* Sol alanda soyut detaylar */}
           <div className="w-12 h-12 border border-white/10 rounded-sm flex items-center justify-center">
             <div className="w-2 h-2 rounded-full bg-[#FF2800] animate-pulse"></div>
           </div>
           <div className="font-mono text-[10px] text-white/30 uppercase tracking-[0.4em] mt-8">
             Vault Access Module
           </div>
           <h2 className="font-sans text-4xl font-bold tracking-tighter text-white/10 uppercase leading-none mt-2">
             IDENTIFICATION <br/> VECTOR
           </h2>
        </div>

        <div className="absolute bottom-12 left-12 flex items-center gap-4 text-[10px] font-mono text-white/20 uppercase tracking-[0.2em]">
          <div className="w-8 h-px bg-white/20"></div>
          <span>Connection Secure</span>
        </div>
      </div>

      {/* SAĞ: Minimalist Form */}
      <div className="w-full lg:w-1/2 min-h-screen relative z-20 flex flex-col justify-center px-8 md:px-24">
        {/* Üst navigasyon */}
        <button 
          onClick={onBack}
          className="absolute top-8 right-8 md:top-12 md:right-12 group flex items-center gap-3 text-[10px] font-medium tracking-[0.2em] uppercase text-white/50 hover:text-white transition-colors cursor-pointer"
        >
          <span className="group-hover:-translate-x-1 transition-transform">Close</span>
          <div className="w-6 h-6 border border-white/10 flex items-center justify-center rounded-sm">
             <ArrowRight size={12} className="opacity-50 group-hover:opacity-100" />
          </div>
        </button>

        <div className="w-full max-w-sm mx-auto">
          <AnimatePresence mode="wait">
            {view === 'login' && (
              <motion.div 
                key="login" 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
              >
                <LoginView setView={setView} />
              </motion.div>
            )}
            {view === 'register' && (
              <motion.div 
                key="register" 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
              >
                <RegisterView setView={setView} />
              </motion.div>
            )}
            {view === 'recovery' && (
              <motion.div 
                key="recovery" 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
              >
                <RecoveryView setView={setView} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function LoginView({ setView }: { setView: (v: AuthState) => void }) {
  return (
    <>
      <div className="mb-16">
        <span className="text-[10px] font-mono text-[#FF2800] block tracking-[0.4em] uppercase mb-4">Identification</span>
        <h2 className="font-sans text-3xl font-bold tracking-tighter leading-none mb-4 uppercase">
          AUTHORIZE ACCESS
        </h2>
        <p className="text-sm text-white/40 font-light leading-relaxed">
           Provide credentials to enter the archive. Unrecognized signatures will be rejected.
        </p>
      </div>

      <form className="space-y-10" onSubmit={(e) => e.preventDefault()}>
        <div className="relative group">
          <input 
            type="email" 
            placeholder="Identity Address (Email)"
            className="w-full bg-transparent border-b border-white/10 focus:border-[#FF2800] text-white font-light text-sm md:text-base pb-3 outline-none transition-colors placeholder:text-white/20 rounded-none peer"
            required
          />
        </div>

        <div className="relative group">
          <input 
            type="password" 
            placeholder="Access Key (Password)"
            className="w-full bg-transparent border-b border-white/10 focus:border-[#FF2800] text-white font-light text-sm md:text-base pb-3 outline-none transition-colors placeholder:text-white/20 rounded-none peer"
            required
          />
          <div className="flex justify-between items-center w-full mt-4">
             <div className="w-1"></div>
             <button 
               type="button" 
               onClick={() => setView('recovery')}
               className="text-[10px] font-mono text-white/30 hover:text-white transition-colors tracking-[0.2em] uppercase cursor-pointer"
             >
               Renew Access
             </button>
          </div>
        </div>

        <button 
          type="submit" 
          className="w-full bg-[#FF2800] text-black font-bold text-[10px] py-4 rounded-sm tracking-[0.2em] uppercase hover:bg-white transition-all duration-300 mt-8 cursor-pointer"
        >
          Verify Identity
        </button>
      </form>

      <div className="mt-20 border-t border-white/10 pt-8">
        <p className="text-[10px] font-mono text-white/30 tracking-[0.1em] uppercase flex items-center justify-between">
          <span>Unregistered entity?</span>
          <button onClick={() => setView('register')} className="text-white hover:text-[#FF2800] transition-colors tracking-widest cursor-pointer">Request Allocation</button>
        </p>
      </div>
    </>
  );
}

function RegisterView({ setView }: { setView: (v: AuthState) => void }) {
  return (
    <>
      <div className="mb-16">
         <span className="text-[10px] font-mono text-[#FF2800] block tracking-[0.4em] uppercase mb-4">Initiation</span>
        <h2 className="font-sans text-3xl font-bold tracking-tighter leading-none mb-4 uppercase">
          ESTABLISH IDENTITY
        </h2>
        <p className="text-sm text-white/40 font-light leading-relaxed">
           Construct your archival signature. Precision is required for optimal matching.
        </p>
      </div>

      <form className="space-y-8" onSubmit={(e) => e.preventDefault()}>
        <input 
          type="text" 
          placeholder="Designated Moniker"
          className="w-full bg-transparent border-b border-white/10 focus:border-[#FF2800] text-white font-light text-sm md:text-base pb-3 outline-none transition-colors placeholder:text-white/20 rounded-none"
          required
        />
        <input 
          type="email" 
          placeholder="Contact Vector (Email)"
          className="w-full bg-transparent border-b border-white/10 focus:border-[#FF2800] text-white font-light text-sm md:text-base pb-3 outline-none transition-colors placeholder:text-white/20 rounded-none"
          required
        />
        <input 
          type="password" 
          placeholder="Encryption Key"
          className="w-full bg-transparent border-b border-white/10 focus:border-[#FF2800] text-white font-light text-sm md:text-base pb-3 outline-none transition-colors placeholder:text-white/20 rounded-none"
          required
        />

        <button 
          type="submit" 
          className="w-full border border-white/10 text-white/70 hover:text-white hover:bg-white/5 font-bold text-[10px] py-4 rounded-sm tracking-[0.2em] uppercase transition-all duration-300 mt-8 cursor-pointer"
        >
          Initialize Archive
        </button>
      </form>

      <div className="mt-20 border-t border-white/10 pt-8 gap-4 flex flex-col">
        <button onClick={() => setView('login')} className="group flex items-center gap-3 text-[10px] font-mono text-white/30 hover:text-white transition-colors tracking-[0.2em] uppercase cursor-pointer">
          <ArrowLeft size={12} className="group-hover:-translate-x-1 transition-transform" />
          <span>Return to Identification</span>
        </button>
      </div>
    </>
  );
}

function RecoveryView({ setView }: { setView: (v: AuthState) => void }) {
  return (
    <>
      <div className="mb-16">
        <span className="text-[10px] font-mono text-[#FF2800] block tracking-[0.4em] uppercase mb-4">Recovery Protocol</span>
        <h2 className="font-sans text-3xl font-bold tracking-tighter leading-none mb-4 uppercase">
          RESTORE CONNECTION
        </h2>
        <p className="text-sm text-white/40 font-light leading-relaxed">
           Provide your registered vector. An override sequence will be transmitted immediately.
        </p>
      </div>

      <form className="space-y-10" onSubmit={(e) => e.preventDefault()}>
        <input 
          type="email" 
          placeholder="Identity Address (Email)"
          className="w-full bg-transparent border-b border-white/10 focus:border-[#FF2800] text-white font-light text-sm md:text-base pb-3 outline-none transition-colors placeholder:text-white/20 rounded-none"
          required
        />

        <button 
          type="submit" 
          className="w-full border border-white/10 text-[#FF2800] hover:bg-[#FF2800]/10 font-bold text-[10px] py-4 rounded-sm tracking-[0.2em] uppercase transition-all duration-300 mt-8 cursor-pointer"
        >
          Transmit Protocol
        </button>
      </form>

      <div className="mt-20 border-t border-white/10 pt-8">
        <button onClick={() => setView('login')} className="group flex items-center gap-3 text-[10px] font-mono text-white/30 hover:text-white transition-colors tracking-[0.2em] uppercase cursor-pointer">
          <ArrowLeft size={12} className="group-hover:-translate-x-1 transition-transform" />
          <span>Abort Recovery</span>
        </button>
      </div>
    </>
  );
}
