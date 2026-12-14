import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

interface BrandLogoProps {
  variant?: 'horizontal' | 'vertical';
  size?: 'sm' | 'md' | 'lg';
  iconOnly?: boolean;
  className?: string;
  onClick?: () => void;
}

const PixelPinFallback: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <rect width="32" height="32" rx="6" fill="#1D1618" />
    {/* Pixelated location pin */}
    <rect x="11" y="6" width="10" height="3" fill="#FF7900" />
    <rect x="8" y="9" width="4" height="3" fill="#FF7900" />
    <rect x="20" y="9" width="4" height="3" fill="#FF7900" />
    <rect x="7" y="12" width="4" height="5" fill="#FF7900" />
    <rect x="21" y="12" width="4" height="5" fill="#FF7900" />
    <rect x="8" y="17" width="16" height="3" fill="#FF7900" />
    <rect x="10" y="20" width="12" height="3" fill="#E85A1B" />
    <rect x="12" y="23" width="8" height="3" fill="#D94225" />
    <rect x="14" y="26" width="4" height="2" fill="#D94225" />
    {/* Dispersed pixel accents */}
    <rect x="22" y="6" width="2" height="2" fill="#9BCB3C" />
    <rect x="25" y="4" width="2" height="2" fill="#2CB5A0" />
    <rect x="26" y="7" width="2" height="2" fill="#2196F3" />
    <rect x="24" y="10" width="2" height="2" fill="#FF9800" />
  </svg>
);

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'horizontal',
  size = 'md',
  iconOnly = false,
  className = '',
  onClick,
}) => {
  const { goToHome } = useApp();
  const [imgError, setImgError] = useState(false);

  const iconSizes = {
    sm: 'w-8 h-8 sm:w-9 sm:h-9',
    md: 'w-10 h-10 sm:w-11 sm:h-11',
    lg: 'w-14 h-14 sm:w-16 sm:h-16',
  };

  const textSizes = {
    sm: 'text-[11px] min-[380px]:text-xs sm:text-base',
    md: 'text-base sm:text-lg',
    lg: 'text-xl sm:text-2xl',
  };

  const logoSrc = '/assets/brand/jamaicaplace-logo.png';
  const logoWebpSrc = '/assets/brand/jamaicaplace-logo-160.webp';
  const pixelDim = size === 'sm' ? 36 : size === 'md' ? 44 : 64;

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (onClick) {
      onClick();
      return;
    }
    goToHome();
  };

  const renderLogoMedia = () =>
    !imgError ? (
      <picture className="w-full h-full block">
        <source srcSet={logoWebpSrc} type="image/webp" />
        <img
          src={logoSrc}
          alt="Logótipo JamaicaPlace"
          width={pixelDim}
          height={pixelDim}
          loading="eager"
          decoding="async"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover object-center"
        />
      </picture>
    ) : (
      <PixelPinFallback className="w-full h-full" />
    );

  if (variant === 'vertical') {
    return (
      <a
        href="/"
        onClick={handleClick}
        aria-label="Ir para o início do JamaicaPlace"
        className={`inline-flex flex-col items-center gap-2 select-none cursor-pointer touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7900] rounded-xl ${className}`}
      >
        <div
          className={`${iconSizes[size]} rounded-xl overflow-hidden bg-[#1D1618] border border-theme shadow-sm flex items-center justify-center shrink-0`}
        >
          {renderLogoMedia()}
        </div>
        <span
          className={`brand-pixel-text font-pixel font-bold tracking-tight text-primary ${textSizes[size]}`}
        >
          JamaicaPlace
        </span>
      </a>
    );
  }

  return (
    <a
      href="/"
      onClick={handleClick}
      aria-label="Ir para o início do JamaicaPlace"
      className={`inline-flex items-center ${
        iconOnly ? '' : size === 'sm' ? 'gap-1.5 sm:gap-2.5' : 'gap-2.5'
      } min-w-0 select-none cursor-pointer touch-manipulation text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7900] rounded-xl ${className}`}
    >
      <div
        className={`${
          iconOnly ? 'w-8 h-8 min-[380px]:w-9 min-[380px]:h-9' : iconSizes[size]
        } rounded-xl overflow-hidden bg-[#1D1618] border border-theme shadow-sm flex items-center justify-center shrink-0`}
      >
        {renderLogoMedia()}
      </div>
      {!iconOnly && (
        <div className="flex flex-col leading-none min-w-0">
          <span
            className={`brand-pixel-text font-pixel font-bold tracking-tight text-primary truncate ${textSizes[size]}`}
          >
            JamaicaPlace
          </span>
          <span className="font-sans text-[10px] font-medium text-muted tracking-wide hidden sm:block mt-0.5">
            Marketplace de Angola
          </span>
        </div>
      )}
    </a>
  );
};
