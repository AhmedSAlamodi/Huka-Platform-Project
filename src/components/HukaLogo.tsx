interface HukaLogoMarkProps {
  className?: string;
  size?: number;
}

/**
 * Huka Emblem:
 * A modern storytelling arch/portal flowing into a speech-ribbon curve,
 * cradling a bright storytelling nib/spark — symbolizing voice, imagination, and discovery.
 */
export function HukaLogoMark({ className = '', size = 32 }: HukaLogoMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Soft warm backdrop halo */}
      <rect
        x="3"
        y="3"
        width="42"
        height="42"
        rx="14"
        fill="#FFF7ED"
        stroke="#FED7AA"
        strokeWidth="1.5"
      />

      {/* Storytelling Portal Arch + Speech Ribbon Curve */}
      <path
        d="M14 33V22.5C14 16.701 18.701 12 24.5 12C30.299 12 35 16.701 35 22.5V25.5C35 29.642 31.642 33 27.5 33H21.5L16.5 36.5L17.6 32.5"
        stroke="#0EA5E9"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Rising Quill Nib / Creative Flame inside the Portal */}
      <path
        d="M24.5 17.5C27.2 20.4 28.4 23.2 27.3 25.9C26.5 27.8 24.6 28.9 22.7 28.2C20.9 27.5 20.2 25.3 21.1 23.1C21.8 21.3 23.1 19.4 24.5 17.5Z"
        fill="#F97316"
      />

      {/* Mint Sparkle / Story Star */}
      <circle cx="34.5" cy="14" r="2.6" fill="#10B981" />
    </svg>
  );
}

interface HukaBrandLockupProps {
  markSize?: number;
  wordmarkClassName?: string;
  showTagline?: boolean;
  tagline?: string;
}

export function HukaBrandLockup({
  markSize = 36,
  wordmarkClassName = 'text-2xl',
  showTagline = false,
  tagline = 'منصة السرد الإبداعي للأطفال',
}: HukaBrandLockupProps) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <HukaLogoMark size={markSize} className="shrink-0" />
      <span className="flex flex-col leading-none">
        <span className={`font-brand text-slate-900 ${wordmarkClassName}`}>حُكا</span>
        {showTagline && (
          <span className="font-tagline text-xs text-slate-600 mt-1">{tagline}</span>
        )}
      </span>
    </span>
  );
}
