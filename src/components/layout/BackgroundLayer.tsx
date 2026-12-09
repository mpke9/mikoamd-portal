'use client';

import React from 'react';

export type BackgroundPreset = 'aurora' | 'stars' | 'grid' | 'bubbles' | 'mesh' | 'none';
export type AccentColor = 'violet' | 'cyan' | 'rose' | 'emerald' | 'amber' | 'blue';

const ACCENT_VALUES: Record<AccentColor, string> = {
  violet: '#8b5cf6',
  cyan: '#06b6d4',
  rose: '#f43f5e',
  emerald: '#10b981',
  amber: '#f59e0b',
  blue: '#3b82f6',
};

interface Props {
  preset: BackgroundPreset;
  accentColor: AccentColor;
  motionEnabled: boolean;
  customBackgroundUrl?: string;
}

export function BackgroundLayer({ preset, accentColor, motionEnabled, customBackgroundUrl }: Props) {
  let safeCustomUrl = '';
  try {
    const parsed = customBackgroundUrl ? new URL(customBackgroundUrl) : null;
    if (parsed?.protocol === 'https:') safeCustomUrl = encodeURI(parsed.toString());
  } catch { /* Ignore invalid custom background URLs */ }
  return (
    <div
      aria-hidden="true"
      className={`site-background site-background--${preset} ${motionEnabled ? '' : 'site-background--still'} ${safeCustomUrl ? 'site-background--custom' : ''}`}
      style={{
        '--site-accent': ACCENT_VALUES[accentColor],
        ...(safeCustomUrl ? { backgroundImage: `linear-gradient(rgba(9,9,11,.58), rgba(9,9,11,.58)), url("${safeCustomUrl}")` } : {}),
      } as React.CSSProperties}
    >
      {preset === 'bubbles' && (
        <div className="background-bubbles">
          {Array.from({ length: 8 }, (_, index) => <span key={index} />)}
        </div>
      )}
      {preset === 'aurora' && <div className="background-aurora" />}
      {preset === 'mesh' && <div className="background-mesh" />}
    </div>
  );
}
