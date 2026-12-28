import { useEffect, useState } from 'react';

export const BRAND_LOGO_URL = '/assets/aistudio/1798442280631_317b8e9d.png';

interface BrandSplashProps {
  onDone: () => void;
}

export function BrandSplash({ onDone }: BrandSplashProps) {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setFading(true), 1250);
    const doneTimer = window.setTimeout(onDone, 1650);

    const handleSkip = () => {
      setFading(true);
      window.setTimeout(onDone, 220);
    };

    window.addEventListener('keydown', handleSkip, { once: true });
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
      window.removeEventListener('keydown', handleSkip);
    };
  }, [onDone]);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Lewati intro Geccko Game"
      onClick={() => {
        setFading(true);
        window.setTimeout(onDone, 200);
      }}
      className={`fixed inset-0 z-[100] flex cursor-pointer flex-col items-center justify-center bg-gradient-to-b from-[#6fd0f6] via-[#a9dff5] to-[#fff5d6] p-6 transition-opacity duration-400 ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* Top rainbow ribbon */}
      <div aria-hidden="true" className="fixed top-0 right-0 left-0 flex h-2">
        {['#f8e14b', '#7b53a2', '#4aad5c', '#32a4de', '#c85592', '#ee9a32', '#dc3532'].map(
          (color) => (
            <span key={color} style={{ backgroundColor: color }} className="h-full flex-1" />
          )
        )}
      </div>

      <div className="animate-brand-pop flex flex-col items-center text-center">
        <div className="rounded-[2rem] border-[4px] border-[#1f2124] bg-white px-7 py-5 shadow-[0_12px_0_rgba(31,33,36,0.16)] sm:px-10 sm:py-6">
          <img
            src={BRAND_LOGO_URL}
            alt="Geccko Game"
            className="h-28 w-auto object-contain sm:h-40"
          />
        </div>

        <div className="mt-5 font-serif text-xl font-bold tracking-tight text-[#1f2124] sm:text-2xl">
          Ular Tangga Ceria
        </div>
        <div className="mt-1 text-xs font-semibold text-[#4a4236]">
          Ketuk layar untuk langsung mulai
        </div>

        {/* Rainbow shimmer progress bar */}
        <div className="mt-4 h-2 w-44 overflow-hidden rounded-full border-2 border-[#1f2124] bg-white">
          <div className="animate-brand-bar h-full rounded-full bg-gradient-to-r from-[#32a4de] via-[#f8e14b] via-60% to-[#4aad5c]" />
        </div>
      </div>
    </div>
  );
}
