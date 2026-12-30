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
      <img
        src={LULUSAJA_LOGO_SRC}
        alt="Logo LulusAja"
        className={`${iconSize} object-contain shrink-0`}
        width={40}
        height={40}
      />
      <span className={`font-heading font-bold tracking-[-0.03em] leading-none ${textSize}`}>
        <span className={inverted ? 'text-[#F5F5FA]' : 'text-[#191B30] dark:text-[#F5F5FA]'}>
          Lulus
        </span>
        <span className={inverted ? 'text-[#A99CFF]' : 'text-[#5145B8] dark:text-[#A99CFF]'}>
          Aja
        </span>
      </span>
    </span>
  );
}
