import { useEffect, useState } from 'react';

export type EffectiveConnectionType = 'slow-2g' | '2g' | '3g' | '4g' | 'unknown';

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: EffectiveConnectionType;
  downlink?: number;
  addEventListener?: (type: string, listener: EventListenerOrEventListenerObject) => void;
  removeEventListener?: (type: string, listener: EventListenerOrEventListenerObject) => void;
}

export interface NetworkProfile {
  online: boolean;
  saveData: boolean;
  effectiveType: EffectiveConnectionType;
  isSaveDataOrSlow: boolean;
  isConstrained: boolean;
  prefersReducedMotion: boolean;
}

function getNavigatorConnection(): NetworkInformationLike | null {
  if (typeof navigator === 'undefined') return null;
  const nav = navigator as Navigator & {
    connection?: NetworkInformationLike;
    mozConnection?: NetworkInformationLike;
    webkitConnection?: NetworkInformationLike;
  };
  return nav.connection || nav.mozConnection || nav.webkitConnection || null;
}

export function getNetworkProfile(): NetworkProfile {
  const online = typeof navigator !== 'undefined' ? navigator.onLine !== false : true;
  const conn = getNavigatorConnection();
  const saveData = Boolean(conn?.saveData);
  const effectiveType: EffectiveConnectionType = conn?.effectiveType || 'unknown';
  const isSaveDataOrSlow =
    saveData || effectiveType === 'slow-2g' || effectiveType === '2g';
  const isConstrained = isSaveDataOrSlow || effectiveType === '3g';
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  return {
    online,
    saveData,
    effectiveType,
    isSaveDataOrSlow,
    isConstrained,
    prefersReducedMotion,
  };
}

export function useNetworkProfile(): NetworkProfile {
  const [profile, setProfile] = useState<NetworkProfile>(() => getNetworkProfile());

  useEffect(() => {
    const refresh = () => setProfile(getNetworkProfile());
    const conn = getNavigatorConnection();
    const mq =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    window.addEventListener('online', refresh);
    window.addEventListener('offline', refresh);
    conn?.addEventListener?.('change', refresh);
    mq?.addEventListener?.('change', refresh);

    return () => {
      window.removeEventListener('online', refresh);
      window.removeEventListener('offline', refresh);
      conn?.removeEventListener?.('change', refresh);
      mq?.removeEventListener?.('change', refresh);
    };
  }, []);

  return profile;
}
