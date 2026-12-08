import React, { useEffect, useState } from 'react';
import { sanitizeSafeUrl } from '../../lib/domain';
import { getSignedAssetUrl } from '../../lib/api';

interface AvatarProps {
  name: string;
  imageUrl?: string | null;
  avatarPath?: string | null;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_MAP = {
  sm: 'w-7 h-7 text-[11px]',
  md: 'w-9 h-9 text-xs',
  lg: 'w-12 h-12 text-sm',
};

const signedAvatarCache = new Map<string, string>();

export const Avatar: React.FC<AvatarProps> = ({ name, imageUrl, avatarPath, size = 'md' }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(() =>
    avatarPath ? signedAvatarCache.get(avatarPath) ?? null : null
  );

  useEffect(() => {
    setImgFailed(false);
    if (imageUrl || !avatarPath) {
      setResolvedUrl(null);
      return;
    }
    const cached = signedAvatarCache.get(avatarPath);
    if (cached) {
      setResolvedUrl(cached);
      return;
    }
    let active = true;
    getSignedAssetUrl('avatars', avatarPath)
      .then((url) => {
        if (!active) return;
        if (url) {
          signedAvatarCache.set(avatarPath, url);
          setResolvedUrl(url);
        }
      })
      .catch(() => {
        // Fall back to initials
      });
    return () => {
      active = false;
    };
  }, [imageUrl, avatarPath]);

  const safeSrc = sanitizeSafeUrl(imageUrl ?? resolvedUrl);
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  if (safeSrc && !imgFailed) {
    return (
      <img
        src={safeSrc}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${SIZE_MAP[size]} rounded-lg object-cover border border-[#E2E8F0] dark:border-[#263449] shrink-0`}
      />
    );
  }

  return (
    <span
      aria-label={name}
      className={`${SIZE_MAP[size]} rounded-lg bg-[#2563EB]/10 dark:bg-[#3B82F6]/15 text-[#1D4ED8] dark:text-[#93C5FD] font-semibold inline-flex items-center justify-center border border-[#2563EB]/20 dark:border-[#3B82F6]/25 shrink-0 select-none`}
    >
      {initials || 'CG'}
    </span>
  );
};
