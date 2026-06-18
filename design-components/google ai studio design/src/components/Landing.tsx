import {
  ArrowRight,
  ArrowUpRight,
  Disc3,
  AudioLines,
  Fingerprint,
  ChevronRight,
  Database
} from 'lucide-react';
import { useRef } from 'react';

interface LandingProps {
  onNavigateToAuth: () => void;
  onNavigateToPricing: () => void;
}

export function Landing({ onNavigateToAuth, onNavigateToPricing }: LandingProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  return (
    <div ref={containerRef} className="relative min-h-screen w-full bg-[#0A0A0A]">
      {/* 3D CANVA & ARKA PLAN KATMANI (pointer-events-none) */}
      <div className="fixed inset-0 z-0 pointer-events-none opacity-20">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] sm:w-[800px] sm:h-[800px] rounded-full bg-gradient-to-tr from-[#FF2800] to-transparent blur-[120px] mix-blend-screen"></div>
        <div className="absolute top-1/4 right-1/4 w-[300px] h-[300px] border border-white/5 rounded-full"></div>
        <div className="absolute bottom-1/4 left-1/4 w-[450px] h-[450px] border border-white/5 rounded-full"></div>
      </div>
      <div className="fixed inset-0 z-0 pointer-events-none bg-noise mix-blend-overlay opacity-30"></div>

      <main className="relative z-10 pointer-events-none flex flex-col w-full overflow-hidden">
        {/* HEADER */}
        <header className="absolute top-0 left-0 w-full p-8 flex justify-between items-center z-50 pointer-events-auto">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 border-2 border-[#FF2800] rounded-sm flex items-center justify-center">
              <div className="w-1.5 h-1.5 bg-[#FF2800] rounded-full animate-pulse"></div>
            </div>
            <div className="font-sans font-bold tracking-tighter text-xl uppercase text-white">ROSSO</div>
          </div>
          <nav className="hidden md:flex gap-12 text-[10px] font-medium tracking-[0.2em] text-white/50 uppercase">
            <button onClick={onNavigateToPricing} className="border-b border-transparent hover:border-white/20 pb-1 hover:text-white transition-colors cursor-pointer tracking-[0.2em]">Cohorts & Access</button>
            <a href="#past" className="border-b border-transparent hover:border-white/20 pb-1 hover:text-white transition-colors">Analytics</a>
            <a href="#present" className="border-b border-transparent hover:border-white/20 pb-1 hover:text-white transition-colors">Migration</a>
          </nav>
          <div className="flex items-center gap-4">
            <div className="hidden lg:block text-[10px] font-mono opacity-30 uppercase pr-8 border-r border-white/10">System Status: Optimal / 24-Bit</div>
            <button onClick={onNavigateToAuth} className="text-[10px] font-medium tracking-[0.2em] uppercase text-white/50 hover:text-white transition-colors">
              Sign In
            </button>
          </div>
        </header>

        {/* HERO (GİRİŞ) */}
        <section data-scroll-section className="container mx-auto px-12 min-h-[100svh] flex flex-col justify-center pt-24 pb-12 relative">
          <div className="relative max-w-4xl">
            <span className="block text-[10px] font-mono text-[#FF2800] mb-4 tracking-[0.4em] uppercase">Est. 2024 / Institutional Audio Archive</span>
            
            <h1 className="font-sans text-[14vw] md:text-[100px] xl:text-[112px] font-bold tracking-tighter leading-[0.85] mb-8 w-full uppercase">
              PROJECT <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-b from-white to-white/20">
                ROSSO.
              </span>
            </h1>
            
            <div className="flex flex-col md:flex-row gap-8 md:gap-24 items-start md:items-center">
              <p className="max-w-md text-sm text-white/50 leading-relaxed font-light">
                A private, zero-latency preservation facility for your sonic identity. Not for everyone. Built for the archivist. Absolute fidelity.
              </p>
              
              <div className="pointer-events-auto flex flex-col sm:flex-row gap-4 shrink-0 mt-4 md:mt-0">
                <button 
                  onClick={onNavigateToAuth}
                  className="bg-[#FF2800] text-black font-bold text-[10px] sm:text-xs px-10 py-4 rounded-sm tracking-[0.2em] uppercase hover:bg-[#CC2000] transition-all transform hover:-translate-y-0.5 flex items-center justify-center gap-3 flex-1 sm:flex-none"
                >
                  Enter the Archive
                  <ArrowRight size={16} strokeWidth={2} className="hidden sm:block" />
                </button>
              </div>
            </div>
          </div>

          <div className="absolute top-1/2 right-12 -translate-y-1/2 hidden lg:flex flex-col gap-8 opacity-40">
            <div className="w-[1px] h-32 bg-gradient-to-b from-transparent via-white to-transparent mx-auto"></div>
            <span className="rotate-90 text-[10px] tracking-[0.5em] uppercase font-light translate-y-24 whitespace-nowrap">Archives Section / A01</span>
          </div>
        </section>

        {/* BÖLÜM 01: THE PAST */}
        <section id="past" data-scroll-section className="container mx-auto px-12 py-32 md:py-40 relative border-t border-white/10">
          <div className="flex flex-col lg:flex-row justify-between items-start gap-16 md:gap-32 w-full">
            <div className="w-full lg:w-1/2">
              <div className="mb-8">
                <span className="text-[10px] font-mono text-[#FF2800] block tracking-[0.4em] uppercase mb-4">01 — PAST</span>
                <h2 className="font-sans text-4xl md:text-5xl lg:text-5xl xl:text-6xl font-bold tracking-tighter leading-[1.1]">
                  Chronicle your auditory history.
                </h2>
              </div>
              <p className="max-w-md text-sm text-white/50 leading-relaxed font-light mb-10">
                Precise extraction and archival of your historical taste analytics. We preserve your raw listening data safely within our encrypted vaults, rendering it immune to platform degradation or licensing expirations.
              </p>
              
              <button className="pointer-events-auto border border-white/10 text-white/70 hover:text-white px-8 py-4 text-[10px] font-bold tracking-[0.2em] hover:bg-white/5 transition-all rounded-sm uppercase inline-flex items-center gap-3 group">
                Review Export Protocol
                <ArrowUpRight className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" size={16} strokeWidth={2} />
              </button>
            </div>

            <div className="w-full lg:w-1/3 relative pointer-events-auto">
              <div className="bg-[#0A0A0A] border border-white/10 p-10 group hover:bg-white/5 transition-all relative overflow-hidden rounded-sm cursor-default">
                <div className="flex items-center justify-between mb-8">
                  <Database size={20} className="text-white/40" />
                  <div className="flex items-center gap-2">
                     <span className="w-1.5 h-1.5 rounded-full bg-[#FF2800] animate-pulse"></span>
                     <span className="font-mono text-[10px] text-white/40 tracking-[0.2em] uppercase">Secure Payload</span>
                  </div>
                </div>

                <div className="space-y-6 font-mono text-[10px] tracking-[0.1em] text-white/40 uppercase">
                  <div className="flex items-center justify-between border-b border-white/5 pb-3 group-hover:border-white/10 transition-colors">
                    <span>Parsed Tracks</span> 
                    <span className="text-white">124,592</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-white/5 pb-3 group-hover:border-white/10 transition-colors">
                    <span>Unique Clusters</span> 
                    <span className="text-white">8,931</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-white/5 pb-3 group-hover:border-white/10 transition-colors">
                    <span>Integrity Hash</span> 
                    <span className="text-white break-all">SHA-256</span>
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <span>Temporal Range</span> 
                    <span className="text-white">2014—Present</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* BÖLÜM 02: THE PRESENT */}
        <section id="present" data-scroll-section className="container mx-auto px-12 py-32 md:py-40 relative border-t border-white/10">
          <div className="flex flex-col lg:flex-row-reverse justify-between items-center gap-16 md:gap-32 w-full">
            <div className="w-full lg:w-1/2">
              <div className="mb-8">
                <span className="text-[10px] font-mono text-[#FF2800] block tracking-[0.4em] uppercase mb-4">02 — PRESENT</span>
                <h2 className="font-sans text-4xl md:text-5xl lg:text-5xl xl:text-6xl font-bold tracking-tighter leading-[1.1]">
                  Absolute fidelity across ecosystems.
                </h2>
              </div>
              <p className="max-w-md text-sm text-white/50 leading-relaxed font-light mb-10">
                Seamless cross-platform migration powered by deep ISRC registry matching. Your library identity remains undivided and mathematically precise, regardless of the commercial streaming ecosystem you currently inhabit.
              </p>
              
              <div className="flex items-center gap-4 md:gap-6 mb-12 border-l border-white/10 pl-6 h-16">
                <div className="w-10 h-10 md:w-12 md:h-12 shrink-0 rounded-full border border-white/10 flex items-center justify-center bg-white/5">
                  <Disc3 size={16} strokeWidth={1.5} className="text-white/40"/>
                </div>
                <div className="flex-1 h-[1px] bg-gradient-to-r from-white/10 via-white/5 to-transparent"></div>
                <div className="w-10 h-10 md:w-12 md:h-12 shrink-0 border border-[#FF2800]/30 flex items-center justify-center bg-[#FF2800]/10 rotate-45 transform">
                  <Fingerprint size={16} strokeWidth={1.5} className="text-[#FF2800] -rotate-45"/>
                </div>
                <div className="flex-1 h-[1px] bg-gradient-to-l from-white/10 via-white/5 to-transparent"></div>
                <div className="w-10 h-10 md:w-12 md:h-12 shrink-0 rounded-full border border-white/10 flex items-center justify-center bg-white/5">
                  <AudioLines size={16} strokeWidth={1.5} className="text-white/40"/>
                </div>
              </div>
              
              <button className="pointer-events-auto border border-white/10 text-white/70 hover:text-white px-8 py-4 text-[10px] font-bold tracking-[0.2em] hover:bg-white/5 transition-all rounded-sm uppercase inline-flex items-center gap-3 group">
                Initialize Matching Engine
                <ArrowRight className="group-hover:translate-x-1 transition-transform" size={16} strokeWidth={2} />
              </button>
            </div>
          </div>
        </section>

        {/* BÖLÜM 03: THE FUTURE */}
        <section id="future" data-scroll-section className="container mx-auto px-12 py-32 md:py-48 relative border-t border-white/10 flex justify-center text-center">
          <div className="max-w-2xl flex flex-col items-center">
            <span className="text-[10px] font-mono text-[#FF2800] block tracking-[0.4em] uppercase mb-6 w-full md:w-auto">03 — FUTURE</span>
            
            <h2 className="font-sans text-5xl md:text-6xl lg:text-7xl font-bold tracking-tighter mb-8 leading-tight">
              Autonomous curation.
            </h2>
            
            <p className="text-sm text-white/50 leading-relaxed font-light mb-12">
              The archive is not static. Our predictive synchronization and generative logic ensure your library breathes, evolves, and sustains your refined taste without manual intervention.
            </p>
            
            <div className="pointer-events-auto flex flex-col items-center w-full max-w-xs">
              <button 
                onClick={onNavigateToAuth}
                className="w-full bg-[#FF2800] text-black font-bold text-xs py-4 rounded-sm tracking-[0.2em] uppercase hover:bg-[#CC2000] transition-all transform hover:-translate-y-0.5 flex items-center justify-center gap-3 group"
              >
                Enter the Vault
                <ChevronRight size={16} strokeWidth={2} className="group-hover:translate-x-1 transition-transform" />
              </button>
              
              <div className="mt-12 flex flex-col items-center gap-4 text-[10px] font-mono text-white/20 uppercase tracking-[0.2em]">
                <div className="flex gap-1">
                  <div className="w-1 h-4 bg-white/20"></div>
                  <div className="w-1 h-6 bg-[#FF2800]"></div>
                  <div className="w-1 h-3 bg-white/20"></div>
                  <div className="w-1 h-5 bg-white/20"></div>
                </div>
                <span>Fidelity Monitoring Active</span>
              </div>
            </div>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="container mx-auto px-12 py-10 border-t border-white/10 pointer-events-auto z-50">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="font-sans font-bold tracking-tighter text-lg uppercase text-white/50">ROSSO.</div>
            <div className="font-mono text-[10px] text-white/30 uppercase tracking-[0.2em] text-center md:text-left">
              © {new Date().getFullYear()} Project Rosso. System Status: Optimal / 24-Bit.
            </div>
          </div>
        </footer>

      </main>
    </div>
  );
}
