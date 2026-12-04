import React from 'react';
import type { CharacterRole } from '../../types/simulation';

interface CharacterPortraitSVGProps {
  role: CharacterRole;
  name: string;
  calmMode?: boolean;
}

export const CharacterPortraitSVG: React.FC<CharacterPortraitSVGProps> = ({
  role,
  name,
  calmMode = false,
}) => {
  const accent = role === 'colleague' ? 'rgba(255, 255, 255, 0.65)' : '#cf8047';

  return (
    <svg
      viewBox="0 0 96 96"
      className="h-16 w-16 shrink-0 rounded-[0.875rem] border border-white/15 bg-[#121212]"
      role="img"
      aria-label={`Portrait illustration of ${name}`}
    >
      <line x1="48" y1="4" x2="48" y2="92" stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
      <line x1="4" y1="48" x2="92" y2="48" stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
      <rect x="6" y="6" width="84" height="84" rx="10" fill="none" stroke={accent} strokeOpacity="0.35" />

      {role === 'authority' && (
        <g>
          <path
            d="M18 88 C20 66, 32 58, 48 58 C64 58, 76 66, 78 88 Z"
            fill="#1c1c1c"
            stroke="#ffffff"
            strokeOpacity="0.5"
            strokeWidth="1.2"
          />
          <polyline points="38,59 48,75 58,59" fill="none" stroke="#cf8047" strokeWidth="1.5" />
          <circle
            cx="48"
            cy="36"
            r="14"
            fill="#141414"
            stroke="#ffffff"
            strokeOpacity="0.7"
            strokeWidth="1.2"
          />
          <path d="M35 32 C37 22, 59 22, 61 32" fill="none" stroke="#cf8047" strokeWidth="1.5" />
          <rect x="61" y="66" width="12" height="16" fill="#0a0a0a" stroke="#cf8047" strokeWidth="1" />
        </g>
      )}

      {role === 'colleague' && (
        <g>
          <path
            d="M20 88 C22 68, 34 60, 48 60 C62 60, 74 68, 76 88 Z"
            fill="#191919"
            stroke="#ffffff"
            strokeOpacity="0.45"
            strokeWidth="1.2"
          />
          <circle
            cx="48"
            cy="38"
            r="13"
            fill="#141414"
            stroke="#ffffff"
            strokeOpacity="0.68"
            strokeWidth="1.2"
          />
          <path
            d="M34 39 C34 23, 62 23, 62 39"
            fill="none"
            stroke="#ffffff"
            strokeOpacity="0.55"
            strokeWidth="1.6"
          />
          <line x1="42" y1="60" x2="48" y2="74" stroke="#cf8047" strokeWidth="1.2" />
          <line x1="54" y1="60" x2="48" y2="74" stroke="#cf8047" strokeWidth="1.2" />
        </g>
      )}

      {role === 'emergency_personnel' && (
        <g>
          <circle
            cx="48"
            cy="42"
            r="22"
            fill="none"
            stroke="#cf8047"
            strokeOpacity="0.55"
            strokeDasharray="4 3"
          />
          <circle cx="48" cy="42" r="10" fill="#1c1c1c" stroke="#ffffff" strokeOpacity="0.75" />
          <polyline
            points="14,72 26,72 32,62 38,80 44,58 50,78 56,64 62,72 82,72"
            fill="none"
            stroke="#cf8047"
            strokeWidth="1.6"
          >
            {!calmMode && (
              <animate
                attributeName="stroke-opacity"
                values="1;0.45;1"
                dur="1.8s"
                repeatCount="indefinite"
              />
            )}
          </polyline>
        </g>
      )}
    </svg>
  );
};
