import type { HukaScreen } from './TopBar.tsx';

interface FooterProps {
  onNavigate: (screen: HukaScreen) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const currentYear = 2026;

  return (
    <footer className="mt-12 border-t border-[#E7E2D8]/80 bg-[#FAF8F4]/72 backdrop-blur-sm">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-24 md:py-7 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-right">
        <div className="space-y-1">
          <div className="font-secondary text-sm sm:text-base font-bold text-[#182230]">
            منصة حُكا
          </div>
          <p className="text-xs text-[#475569]">
            © {currentYear} جميع الحقوق محفوظة لدى منصة حُكا · مغامرة السرد والتعبير للأطفال (8–12 سنة)
          </p>
        </div>

        <nav
          aria-label="روابط تذييل الصفحة"
          className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-xs sm:text-sm font-bold text-[#475569]"
        >
          <button
            type="button"
            onClick={() => onNavigate('welcome')}
            className="hover:text-[#0284C7] transition-colors cursor-pointer"
          >
            البداية
          </button>
          <span className="text-[#D6CFC2]" aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onNavigate('map')}
            className="hover:text-[#0284C7] transition-colors cursor-pointer"
          >
            خارطة المغامرة
          </button>
          <span className="text-[#D6CFC2]" aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onNavigate('parent')}
            className="hover:text-[#0284C7] transition-colors cursor-pointer"
          >
            لوحة ولي الأمر
          </button>
        </nav>
      </div>
    </footer>
  );
}
