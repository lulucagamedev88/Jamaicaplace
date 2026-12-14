import React, { useState } from 'react';
import { useNetworkProfile } from '../utils/network';

interface LocalImageMeta {
  base: string;
  width: number;
  height: number;
}

const LOCAL_OPTIMIZED_IMAGES: Record<string, LocalImageMeta> = {
  '/src/assets/images/jam_tech_place_1796720484217.jpg': {
    base: '/src/assets/images/jam_tech_place_1796720484217',
    width: 1200,
    height: 896,
  },
  '/src/assets/images/jam_fashion_place_1796720486358.jpg': {
    base: '/src/assets/images/jam_fashion_place_1796720486358',
    width: 1200,
    height: 896,
  },
  '/src/assets/images/jam_hero_market_1796720486008.jpg': {
    base: '/src/assets/images/jam_hero_market_1796720486008',
    width: 1376,
    height: 768,
  },
};

export interface OptimizedImageProps {
  src: string;
  alt: string;
  className?: string;
  sizes?: string;
  width?: number;
  height?: number;
  priority?: 'hero' | 'normal';
  fallbackIcon?: React.ReactNode;
}

export const OptimizedImage: React.FC<OptimizedImageProps> = ({
  src,
  alt,
  className = '',
  sizes = '(max-width: 639px) 92vw, (max-width: 1023px) 48vw, 400px',
  width,
  height,
  priority = 'normal',
  fallbackIcon,
}) => {
  const { isSaveDataOrSlow } = useNetworkProfile();
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`w-full h-full bg-surface-secondary flex items-center justify-center text-muted ${className}`}
        aria-label={alt}
      >
        {fallbackIcon || null}
      </div>
    );
  }

  const meta = LOCAL_OPTIMIZED_IMAGES[src];
  const resolvedWidth = width ?? meta?.width;
  const resolvedHeight = height ?? meta?.height;
  const loading = priority === 'hero' ? 'eager' : 'lazy';
  const fetchPriority = priority === 'hero' ? 'high' : 'auto';

  const webpSrcSet = meta
    ? isSaveDataOrSlow
      ? `${meta.base}-480w.webp 480w`
      : `${meta.base}-480w.webp 480w, ${meta.base}-800w.webp 800w, ${meta.base}-1200w.webp 1200w`
    : null;

  const imgElement = (
    <img
      src={src}
      alt={alt}
      width={resolvedWidth}
      height={resolvedHeight}
      loading={loading}
      decoding="async"
      fetchPriority={fetchPriority}
      onLoad={() => setLoaded(true)}
      onError={() => setFailed(true)}
      className={`${className} transition-opacity duration-200 ${
        loaded ? 'opacity-100' : 'opacity-90'
      }`}
    />
  );

  if (webpSrcSet) {
    return (
      <picture className="contents">
        <source
          type="image/webp"
          srcSet={webpSrcSet}
          sizes={isSaveDataOrSlow ? '480px' : sizes}
        />
        {imgElement}
      </picture>
    );
  }

  return imgElement;
};
