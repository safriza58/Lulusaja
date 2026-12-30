export const LULUSAJA_LOGO_SRC =
  '/assets/aistudio/Monogram_L_dengan_centang_menanjak_50a8a229.png';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  inverted?: boolean;
  className?: string;
}

export function BrandLogo({ size = 'md', inverted = false, className = '' }: BrandLogoProps) {
  const iconSize =
    size === 'sm'
      ? 'h-8 w-8'
      : size === 'lg'
        ? 'h-10 w-10'
        : 'h-9 w-9';

  const textSize =
    size === 'sm'
      ? 'text-[17px]'
      : size === 'lg'
        ? 'text-[22px]'
        : 'text-[19px]';

  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap shrink-0 select-none ${className}`}>
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Logo LulusAja"
        className={`${iconSize} shrink-0`}
      >
        <rect
          width="40"
          height="40"
          rx="11"
          className={inverted ? 'fill-[#134E4A]' : 'fill-[#0F172A] dark:fill-[#0F766E]'}
        />
        <path
          d="M12 10.5V27.5H27.5"
          stroke="#F8FAFC"
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M17.5 18.5L21 22L29.5 12.5"
          stroke={inverted ? '#2DD4BF' : '#14B8A6'}
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className={`font-heading font-bold tracking-[-0.03em] leading-none ${textSize}`}>
        <span className={inverted ? 'text-[#F8FAFC]' : 'text-[#0F172A] dark:text-[#F8FAFC]'}>
          Lulus
        </span>
        <span className={inverted ? 'text-[#2DD4BF]' : 'text-[#0F766E] dark:text-[#2DD4BF]'}>
          Aja
        </span>
      </span>
    </span>
  );
}
