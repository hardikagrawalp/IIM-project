import React, { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, X } from 'lucide-react';

interface TitleScreenProps {
  onStartGame: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({ onStartGame }) => {
  const [showBriefing, setShowBriefing] = useState(false);
  const [bgFailed, setBgFailed] = useState(false);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (showBriefing) {
        if (e.key === 'Escape') setShowBriefing(false);
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStartGame();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onStartGame, showBriefing]);

  return (
    <main className="relative h-[100dvh] w-full overflow-x-hidden overflow-y-auto bg-[#060B16] text-[#E6EDF7] flex flex-col justify-between pt-safe pb-safe">
      {!bgFailed ? (
        <img
          src="/src/assets/images/title_bg_1796927800658.jpg"
          alt="Meridian Systems isometric corporate headquarters at twilight"
          referrerPolicy="no-referrer"
          onError={() => setBgFailed(true)}
          className="fixed inset-0 h-full w-full object-cover object-center opacity-90 pointer-events-none"
        />
      ) : (
        <div className="fixed inset-0 bg-gradient-to-br from-[#070D19] via-[#0E1A30] to-[#1A1A26] blueprint-grid pointer-events-none" />
      )}

      <div
        aria-hidden="true"
        className="fixed inset-0 bg-gradient-to-r from-[#050A14]/96 via-[#070E1C]/82 to-[#070E1C]/20 pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-gradient-to-t from-[#050A14]/92 via-transparent to-[#050A14]/45 pointer-events-none"
      />

      <div className="relative z-10 flex items-center justify-between gap-2 px-5 sm:px-12 pt-5 sm:pt-7">
        <div className="flex items-center gap-2 sm:gap-3 text-xs tracking-wide text-[#9EB0CE] min-w-0">
          <span className="truncate">Meridian Systems</span>
          <span className="hidden sm:inline" aria-hidden="true">·</span>
          <span className="hidden sm:inline">Isometric Office Simulation</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-[#D4A359] shrink-0">5-Day Sprint</span>
        </div>
        <button
          type="button"
          onClick={() => setShowBriefing(true)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#CBD5E1] hover:text-[#F8FAFC] transition-colors py-2 px-2.5 sm:px-3 rounded focus-visible:outline-2 focus-visible:outline-[#D4A359] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <BookOpen className="w-3.5 h-3.5 text-[#D4A359]" aria-hidden="true" />
          <span>Guide</span>
        </button>
      </div>

      <section className="relative z-10 max-w-2xl px-6 sm:px-12 my-auto py-10">
        <div className="mb-6 flex items-center gap-4">
          <svg
            width="56"
            height="56"
            viewBox="0 0 56 56"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect
              x="2"
              y="2"
              width="52"
              height="52"
              rx="6"
              fill="#0B1426"
              stroke="#334A74"
              strokeWidth="1.25"
            />
            <polygon
              points="28,12 44,21 28,30 12,21"
              fill="#13223D"
              stroke="#60A5FA"
              strokeWidth="1.4"
            />
            <path
              d="M12 21V31L28 40L44 31V21"
              stroke="#334A74"
              strokeWidth="1.2"
            />
            <path
              d="M19 22C24 31 32 31 37 22"
              stroke="#D4A359"
              strokeWidth="1.8"
              strokeDasharray="3 2"
            />
            <circle cx="28" cy="21" r="3.5" fill="#D4A359" />
            <circle cx="19" cy="22" r="2.5" fill="#93C5FD" />
            <circle cx="37" cy="22" r="2.5" fill="#34D399" />
          </svg>
          <div className="h-px w-14 bg-[#D4A359]/50" aria-hidden="true" />
          <span className="text-xs font-medium tracking-widest uppercase text-[#D4A359]">
            Real-Time Management Simulation
          </span>
        </div>

        <h1 className="font-editorial text-4xl sm:text-6xl font-semibold tracking-tight text-[#F8FAFC] leading-[1.06] mb-3">
          The Shadow Office
        </h1>
        <p className="font-editorial italic text-xl sm:text-2xl text-[#D4A359] mb-6">
          The Org Chart Is Lying.
        </p>

        <p className="text-sm sm:text-base text-[#C2CFE3] leading-relaxed max-w-xl mb-8">
          Run a living isometric office of 12 independent employees racing to ship Project Helios.
          Drag people across desks and departments, build workstations, delegate deliverables, and
          switch between the Formal Hierarchy and Shadow Organisation overlays as live rumours,
          conflicts, and burnout emerge on the floor.
        </p>

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            data-start="true"
            onClick={onStartGame}
            className="inline-flex items-center justify-center gap-2.5 bg-[#D4A359] hover:bg-[#E2B66E] text-[#070D19] font-semibold text-sm px-6 py-3.5 rounded transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F8FAFC] whitespace-nowrap shrink-0"
          >
            <span>Enter Office Floor</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      <footer className="relative z-10 px-6 sm:px-12 pb-6 pt-4 flex flex-wrap items-center justify-between gap-4 text-xs text-[#8FA2C2]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>12 Independent Staff</span>
          <span aria-hidden="true">·</span>
          <span>Isometric Drag &amp; Drop</span>
          <span aria-hidden="true">·</span>
          <span>Live Formal &amp; Shadow Overlays</span>
          <span aria-hidden="true">·</span>
          <span>Real-Time Emergent Challenges</span>
        </div>
        <div className="font-mono text-[11px] text-[#7D90B0]">
          Enter Start · Drag Employees · Space Play/Pause · Esc Menu
        </div>
      </footer>

      {showBriefing && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="briefing-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#040811]/85 p-4"
        >
          <div className="w-full max-w-xl bg-[#0D1629] border border-[#243658] rounded-lg p-6 sm:p-8 shadow-2xl">
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <p className="text-xs font-medium text-[#D4A359] mb-1">Operations Guide</p>
                <h2
                  id="briefing-title"
                  className="font-editorial text-2xl font-semibold text-[#F8FAFC]"
                >
                  Managing The Shadow Office
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowBriefing(false)}
                aria-label="Close guide"
                className="p-2 text-[#9EB0CE] hover:text-[#F8FAFC] rounded transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-sm text-[#C2CFE3] leading-relaxed">
              <p>
                <strong className="text-[#F8FAFC]">Drag &amp; Drop Staff:</strong> Pick up any
                employee on the isometric floor and drop them onto an open desk (or swap with a
                peer) to reorganize teams and spark proximity collaboration.
              </p>
              <p>
                <strong className="text-[#F8FAFC]">Switch Live Overlays:</strong> Toggle between{' '}
                <strong className="text-[#93C5FD]">Formal Org</strong> (reporting chains &amp;
                Unity of Command warnings) and{' '}
                <strong className="text-[#D4A359]">Shadow Org</strong> (hidden trust, grapevine
                rumours, and actual informal influence hubs).
              </p>
              <p>
                <strong className="text-[#F8FAFC]">Manage Real-Time Challenges:</strong> Place new
                desks, assign skill-matched deliverables (Division of Work), open horizontal Gang
                Plank bridges, send stressed workers for coffee breaks, and call All-Hands Huddles
                in the Glass Boardroom to neutralize rumours.
              </p>
            </div>

            <div className="mt-7 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowBriefing(false)}
                className="px-4 py-2 text-xs font-medium text-[#CBD5E1] hover:text-[#F8FAFC] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowBriefing(false);
                  onStartGame();
                }}
                className="px-5 py-2.5 text-xs font-semibold bg-[#D4A359] hover:bg-[#E2B66E] text-[#070D19] rounded cursor-pointer"
              >
                Enter Office Floor
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
