import type { HukaScreen } from './TopBar.tsx';

interface FooterProps {
  onNavigate?: (screen: HukaScreen) => void;
}

export function Footer(_props: FooterProps) {
  const currentYear = 2026;

  return (
    <footer className="mt-10 border-t-2 border-[#26364A]/15 bg-[#FFF9F0]/95">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-7 pb-24 md:py-9 flex flex-col items-center justify-center text-center gap-2">
        <div className="inline-flex items-baseline justify-center gap-1.5 select-none">
          <span className="font-tagline text-xs sm:text-sm font-bold text-[#2B6EA8]">
            منصة
          </span>
          <span className="relative inline-flex flex-col items-center font-brand text-lg sm:text-xl text-[#26364A] leading-tight">
            <span>حُكا</span>
            <svg
              viewBox="0 0 120 12"
              fill="none"
              aria-hidden="true"
              className="w-full h-2 -mt-0.5 text-[#F27C68]"
            >
              <path
                d="M6 8C36 3 84 3 114 8"
                stroke="currentColor"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              <path
                d="M22 10.5C50 8 76 8 100 10"
                stroke="#F4C95D"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
          </span>
        </div>

        <p className="text-xs sm:text-sm font-medium text-[#26364A]/75 leading-relaxed max-w-xl">
          © {currentYear} جميع الحقوق محفوظة لدى منصة حُكا · مغامرة السرد والتعبير للأطفال (8–12 سنة)
        </p>
      </div>
    </footer>
  );
}
