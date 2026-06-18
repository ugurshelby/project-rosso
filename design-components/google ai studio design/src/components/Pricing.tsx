import { ArrowLeft, ArrowRight, ArrowUpRight, Plus } from 'lucide-react';
import { motion } from 'motion/react';

interface PricingProps {
  onBack: () => void;
  onNavigateToAuth: () => void;
}

export function Pricing({ onBack, onNavigateToAuth }: PricingProps) {
  return (
    <div className="min-h-screen w-full bg-[#0A0A0A] relative overflow-hidden">
      {/* BACKGROUND KATMANI */}
      <div className="fixed inset-0 z-0 pointer-events-none opacity-20">
        <div className="absolute bottom-0 right-0 translate-x-1/4 translate-y-1/4 w-[800px] h-[800px] rounded-full bg-gradient-to-tr from-[#FF2800] to-transparent blur-[150px] mix-blend-screen opacity-10"></div>
      </div>
      <div className="fixed inset-0 z-0 pointer-events-none bg-noise mix-blend-overlay opacity-30"></div>

      {/* Üst navigasyon */}
      <header className="absolute top-0 left-0 w-full p-8 flex justify-between items-center z-50 pointer-events-auto">
        <button onClick={onBack} className="group flex items-center gap-4 text-[10px] font-mono text-white/50 hover:text-white transition-colors tracking-[0.2em] uppercase cursor-pointer">
          <div className="w-6 h-6 border border-white/10 flex items-center justify-center rounded-sm">
             <ArrowLeft size={12} className="opacity-50 group-hover:opacity-100 transition-opacity" />
          </div>
          <span className="group-hover:translate-x-1 transition-transform">Return to Archive</span>
        </button>
        
        <div className="flex items-center gap-4">
          <div className="hidden lg:flex items-center gap-3 pr-8 border-r border-white/10">
            <span className="w-1.5 h-1.5 bg-[#FF2800] rounded-full animate-pulse"></span>
            <span className="text-[10px] font-mono opacity-30 uppercase tracking-[0.2em]">Node Capacity: Regulated</span>
          </div>
          <button onClick={onNavigateToAuth} className="text-[10px] font-medium tracking-[0.2em] uppercase text-white/50 hover:text-white transition-colors cursor-pointer pl-4 lg:pl-0">
            Sign In
          </button>
        </div>
      </header>

      <main className="relative z-10 pt-32 pb-24 px-8 md:px-12 w-full max-w-7xl mx-auto flex flex-col">
        {/* Başlık ve Açıklama */}
        <div className="mb-24 flex flex-col md:flex-row md:justify-between md:items-end gap-8">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
          >
            <span className="text-[10px] font-mono text-[#FF2800] block tracking-[0.4em] uppercase mb-6">Allocation Table</span>
            <h1 className="font-sans text-5xl md:text-7xl lg:text-[7rem] font-bold tracking-tighter uppercase leading-[0.85]">
              ACCESS <br/> COHORTS
            </h1>
          </motion.div>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.2, ease: "easeOut" }}
          >
            <p className="max-w-sm text-sm text-white/40 font-light leading-relaxed border-l border-white/10 pl-6 h-fit py-2">
              Cohorts determine your interaction depth with the architecture. Extraction capabilities scale linearly with access tier.
            </p>
          </motion.div>
        </div>

        {/* Katmanlar (Tiers) */}
        <div className="flex flex-col w-full border-t border-white/10">
          
          {/* TIER I: The Index */}
          <div className="py-16 flex flex-col lg:flex-row gap-12 lg:gap-24 relative group border-b border-white/10 hover:bg-white/[0.02] transition-colors duration-500 p-8 -mx-8 sm:px-8">
             <div className="w-full lg:w-1/3 flex flex-col justify-between">
                <div>
                   <span className="text-[10px] font-mono text-white/30 tracking-[0.4em] uppercase block mb-4">Class I</span>
                   <h3 className="font-sans text-4xl md:text-5xl font-bold tracking-tighter uppercase mb-3">The Index</h3>
                   <p className="text-white/40 text-[10px] font-mono tracking-[0.1em] uppercase">Foundational Archival Payload</p>
                </div>
                <div className="mt-12 hidden lg:block">
                  <button onClick={onNavigateToAuth} className="border border-white/10 text-white/70 hover:text-white hover:bg-white/5 font-bold text-[10px] px-8 py-4 rounded-sm tracking-[0.2em] uppercase transition-all duration-300 w-fit cursor-pointer flex items-center gap-3 group-hover:border-white/30">
                     Initialize Request <ArrowRight size={14} className="opacity-50" />
                  </button>
                </div>
             </div>
             
             <div className="w-full lg:w-2/3 flex flex-col md:flex-row gap-12 justify-between">
                <p className="text-sm text-white/50 font-light leading-relaxed max-w-sm lg:pt-2">
                   Essential metadata extraction and preservation. Ensures your auditory history is documented without continuous real-time synchronization.
                </p>
                <div className="w-full md:w-auto">
                  <span className="text-[10px] font-mono text-white/30 tracking-[0.2em] uppercase block mb-6 border-b border-white/5 pb-2">Technical Specs</span>
                  <ul className="space-y-4 font-mono text-[10px] tracking-[0.1em] text-white/40 uppercase">
                     <li className="flex items-center gap-4"><Plus size={12} className="text-white/20"/> Static ISRC Registry</li>
                     <li className="flex items-center gap-4"><Plus size={12} className="text-white/20"/> Basic Taste Analytics</li>
                     <li className="flex items-center gap-4"><Plus size={12} className="text-white/20"/> Standard Encryption</li>
                     <li className="flex items-center gap-4 opacity-30"><Plus size={12} className="text-white/0"/> No Sync Engine</li>
                  </ul>
                </div>
             </div>
             
             {/* Mobil Buton */}
             <div className="mt-8 lg:hidden">
                <button onClick={onNavigateToAuth} className="border border-white/10 text-white/70 hover:text-white hover:bg-white/5 font-bold text-[10px] px-8 py-4 rounded-sm tracking-[0.2em] uppercase transition-all duration-300 w-full cursor-pointer flex justify-center items-center gap-3">
                   Initialize Request <ArrowRight size={14} className="opacity-50" />
                </button>
             </div>
          </div>

          {/* TIER II: The Sentinel */}
          <div className="py-16 flex flex-col lg:flex-row gap-12 lg:gap-24 relative group border-b border-white/10 hover:bg-white/[0.02] transition-colors duration-500 p-8 -mx-8 sm:px-8">
             <div className="w-full lg:w-1/3 flex flex-col justify-between">
                <div>
                   <span className="text-[10px] font-mono text-white/30 tracking-[0.4em] uppercase block mb-4">Class II</span>
                   <h3 className="font-sans text-4xl md:text-5xl font-bold tracking-tighter uppercase mb-3">The Sentinel</h3>
                   <p className="text-white/40 text-[10px] font-mono tracking-[0.1em] uppercase">Autonomous Synchronization</p>
                </div>
                <div className="mt-12 hidden lg:block">
                  <button onClick={onNavigateToAuth} className="border border-white/10 text-white/70 hover:text-white hover:bg-white/5 font-bold text-[10px] px-8 py-4 rounded-sm tracking-[0.2em] uppercase transition-all duration-300 w-fit cursor-pointer flex items-center gap-3 group-hover:border-white/30">
                     Initialize Request <ArrowRight size={14} className="opacity-50" />
                  </button>
                </div>
             </div>
             
             <div className="w-full lg:w-2/3 flex flex-col md:flex-row gap-12 justify-between">
                <p className="text-sm text-white/50 font-light leading-relaxed max-w-sm lg:pt-2">
                   Continuous cross-platform observation. Your archive dynamically adapts to new data nodes, maintaining an absolute reflection of your library.
                </p>
                <div className="w-full md:w-auto">
                  <span className="text-[10px] font-mono text-white/30 tracking-[0.2em] uppercase block mb-6 border-b border-white/5 pb-2">Technical Specs</span>
                  <ul className="space-y-4 font-mono text-[10px] tracking-[0.1em] text-white/40 uppercase">
                     <li className="flex items-center gap-4"><Plus size={12} className="text-white/20"/> Real-time Ecosystem Sync</li>
                     <li className="flex items-center gap-4"><Plus size={12} className="text-white/20"/> 3D Canvas Projection</li>
                     <li className="flex items-center gap-4"><Plus size={12} className="text-white/20"/> Dynamic Behavioral Analytics</li>
                     <li className="flex items-center gap-4"><Plus size={12} className="text-white/20"/> Priority Bandwidth</li>
                  </ul>
                </div>
             </div>
             
             {/* Mobil Buton */}
             <div className="mt-8 lg:hidden">
                <button onClick={onNavigateToAuth} className="border border-white/10 text-white/70 hover:text-white hover:bg-white/5 font-bold text-[10px] px-8 py-4 rounded-sm tracking-[0.2em] uppercase transition-all duration-300 w-full cursor-pointer flex justify-center items-center gap-3">
                   Initialize Request <ArrowRight size={14} className="opacity-50" />
                </button>
             </div>
          </div>

          {/* TIER III: The Collector */}
          <div className="py-16 flex flex-col lg:flex-row gap-12 lg:gap-24 relative group bg-white/[0.02] p-8 -mx-8 sm:px-8 border border-white/10">
             <div className="absolute top-0 right-0 w-64 h-64 bg-[#FF2800] opacity-[0.02] blur-3xl rounded-full pointer-events-none"></div>
             
             <div className="w-full lg:w-1/3 flex flex-col justify-between relative z-10">
                <div>
                   <span className="text-[10px] font-mono text-[#FF2800] tracking-[0.4em] uppercase block mb-4 flex items-center gap-3">
                     <span className="w-1.5 h-1.5 bg-[#FF2800] rounded-full"></span> Class III
                   </span>
                   <h3 className="font-sans text-4xl md:text-5xl font-bold tracking-tighter uppercase mb-3 text-white">The Collector</h3>
                   <p className="text-white/50 text-[10px] font-mono tracking-[0.1em] uppercase">Absolute Archival Horizon</p>
                </div>
                <div className="mt-12 hidden lg:block">
                  <button onClick={onNavigateToAuth} className="bg-[#FF2800] text-black font-bold text-[10px] px-8 py-4 rounded-sm tracking-[0.2em] uppercase transition-all duration-300 hover:bg-white w-fit cursor-pointer flex items-center gap-3 shadow-[0_0_20px_rgba(245,158,11,0.2)]">
                     Acquire Signature <ArrowUpRight size={14} />
                  </button>
                </div>
             </div>
             
             <div className="w-full lg:w-2/3 flex flex-col md:flex-row gap-12 justify-between relative z-10">
                <p className="text-sm text-white/70 font-light leading-relaxed max-w-sm lg:pt-2">
                   No computational constraints. Infinite historical extraction, custom analytical matrices, and unmetered fidelity for the ultimate sonic curator.
                </p>
                <div className="w-full md:w-auto">
                  <span className="text-[10px] font-mono text-white/40 tracking-[0.2em] uppercase block mb-6 border-b border-white/10 pb-2">Technical Specs</span>
                  <ul className="space-y-4 font-mono text-[10px] tracking-[0.1em] text-white/60 uppercase">
                     <li className="flex items-center gap-4"><Plus size={12} className="text-[#FF2800]"/> Infinite Temporal Range</li>
                     <li className="flex items-center gap-4"><Plus size={12} className="text-[#FF2800]"/> Custom Algebraic Clustering</li>
                     <li className="flex items-center gap-4"><Plus size={12} className="text-[#FF2800]"/> Dedicated Archival Node</li>
                     <li className="flex items-center gap-4"><Plus size={12} className="text-[#FF2800]"/> Immutable Vault Storage</li>
                  </ul>
                </div>
             </div>

             {/* Mobil Buton */}
             <div className="mt-8 lg:hidden relative z-10">
                <button onClick={onNavigateToAuth} className="bg-[#FF2800] text-black font-bold text-[10px] px-8 py-4 rounded-sm tracking-[0.2em] uppercase transition-all duration-300 hover:bg-white w-full cursor-pointer flex justify-center items-center gap-3 shadow-[0_0_20px_rgba(245,158,11,0.2)]">
                   Acquire Signature <ArrowUpRight size={14} />
                </button>
             </div>
          </div>
        </div>
      </main>
    </div>
  );
}
