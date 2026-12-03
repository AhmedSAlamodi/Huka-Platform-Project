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
  {
    wrapperGap: string;
    prefix: string;
    brand: string;
    flourish: string;
  }
> = {
  sm: {
    wrapperGap: 'gap-1.5',
    prefix: 'font-tagline text-sm sm:text-base font-bold text-[#2B6EA8] leading-none',
    brand: 'font-brand text-xl sm:text-2xl text-[#26364A] leading-[1.2]',
    flourish: 'w-full h-2 -mt-0.5',
  },
  md: {
    wrapperGap: 'gap-2',
    prefix: 'font-tagline text-base sm:text-lg font-bold text-[#2B6EA8] leading-none',
    brand: 'font-brand text-2xl sm:text-[1.75rem] text-[#26364A] leading-[1.22]',
    flourish: 'w-full h-2.5 -mt-0.5',
  },
  lg: {
    wrapperGap: 'gap-2.5',
    prefix: 'font-tagline text-xl sm:text-2xl font-bold text-[#5799D0] leading-none',
    brand: 'font-brand-oi text-3xl sm:text-4xl text-[#26364A] leading-[1.4]',
    flourish: 'w-full h-3 -mt-1',
  },
};

/**
 * Expressive Arabic storybook wordmark for «منصة حُكا»
 * built purely with curated Arabic typography and a hand-drawn underline flourish.
 */
export function HukaLogo({
  size = 'md',
  showTagline = false,
  tagline = 'مساحة السرد والتعبير الإبداعي (8–12 سنة)',
  className = '',
  asHeading = false,
}: HukaLogoProps) {
  const styles = SIZE_STYLES[size];

  const wordmark = (
    <span className={`inline-flex items-baseline select-none whitespace-nowrap ${styles.wrapperGap}`}>
      <span className={styles.prefix}>منصة</span>
      <span className={`relative inline-flex flex-col items-center px-0.5 ${styles.brand}`}>
        <span>حُكا</span>
        <svg
          viewBox="0 0 120 14"
          fill="none"
          aria-hidden="true"
          className={`text-[#F27C68] ${styles.flourish}`}
        >
          <path
            d="M4 9.5C34 3.5 82 2.5 116 8.5"
            stroke="currentColor"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <path
            d="M18 12C48 8.5 78 8.5 104 11"
            stroke="#F4C95D"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      </span>
    </span>
  );

  const content = showTagline ? (
    <span className="inline-flex flex-col items-start gap-2">
      {wordmark}
      <span className="font-tagline text-xs sm:text-sm font-semibold text-[#26364A]/75 leading-relaxed">
        {tagline}
      </span>
    </span>
  ) : (
    wordmark
  );

  if (asHeading) {
    return <h1 className={className}>{content}</h1>;
  }

  return <span className={`inline-flex items-center ${className}`}>{content}</span>;
}
