export type HukaLogoSize = 'sm' | 'md' | 'lg';

interface HukaLogoProps {
  size?: HukaLogoSize;
  showTagline?: boolean;
  tagline?: string;
  className?: string;
  asHeading?: boolean;
}

const SIZE_STYLES: Record<
  HukaLogoSize,
  { badge: string; lineOne: string; lineTwo: string }
> = {
  sm: {
    badge: 'rounded-2xl px-3.5 py-1.5',
    lineOne: 'font-tagline text-[11px] font-bold text-[#0369A1] leading-[1.2]',
    lineTwo: 'font-brand text-lg sm:text-xl text-[#EA580C] leading-[1.2]',
  },
  md: {
    badge: 'rounded-2xl px-4 py-1.5',
    lineOne: 'font-tagline text-[11px] sm:text-xs font-bold text-[#0369A1] leading-[1.15]',
    lineTwo: 'font-brand text-lg sm:text-[1.35rem] text-[#EA580C] leading-[1.18]',
  },
  lg: {
    badge: 'rounded-3xl px-7 py-4 sm:px-9 sm:py-5',
    lineOne: 'font-tagline text-base sm:text-lg font-bold text-[#0369A1] leading-[1.25]',
    lineTwo: 'font-brand text-3xl sm:text-4xl text-[#EA580C] leading-[1.28]',
  },
};

/**
 * Two-line Arabic typographic logo for «منصة حُكا»
 * centered over a warm, kid-friendly pastel gradient badge.
 */
export function HukaLogo({
  size = 'md',
  showTagline = false,
  tagline = 'مساحة السرد والتعبير الإبداعي (8–12 سنة)',
  className = '',
  asHeading = false,
}: HukaLogoProps) {
  const styles = SIZE_STYLES[size];

  const badge = (
    <span
      className={`inline-flex flex-col items-center justify-center text-center select-none bg-gradient-to-br from-[#FFF4CC] via-[#FFE2BC] to-[#D6EEFF] border border-[#FCD9A8] shadow-[0_6px_18px_rgba(234,88,12,0.12)] ${styles.badge}`}
    >
      <span className={styles.lineOne}>منصة</span>
      <span className={styles.lineTwo}>حُكا</span>
    </span>
  );

  const content = showTagline ? (
    <span className="inline-flex flex-col items-start gap-2.5">
      {badge}
      <span className="font-tagline text-xs sm:text-sm text-[#475569] leading-relaxed">
        {tagline}
      </span>
    </span>
  ) : (
    badge
  );

  if (asHeading) {
    return <h1 className={className}>{content}</h1>;
  }

  return <span className={`inline-flex ${className}`}>{content}</span>;
}
