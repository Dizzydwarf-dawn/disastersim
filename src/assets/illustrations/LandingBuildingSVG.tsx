import React, { useState } from 'react';

export interface FloorSpec {
  id: string;
  code: string;
  name: string;
  elevation: string;
  detail: string;
  floorIndex: number;
}

export const TOWER_FLOORS: FloorSpec[] = [
  {
    id: 'fl-10',
    code: 'FL-10',
    name: 'EXECUTIVE & ROOF ACCESS',
    elevation: '+38.5M',
    detail: 'Secondary HVAC return · Dual stairwell bulkhead',
    floorIndex: 0,
  },
  {
    id: 'fl-07',
    code: 'FL-07',
    name: 'NORTH OPERATIONS WING',
    elevation: '+24.5M',
    detail: 'Active scenario sector · Riser 07-B & Stairwell B',
    floorIndex: 3,
  },
  {
    id: 'fl-04',
    code: 'FL-04',
    name: 'CENTRAL ANALYTICS DECK',
    elevation: '+14.0M',
    detail: 'Open-plan desks · Pressurized east core',
    floorIndex: 6,
  },
  {
    id: 'fl-01',
    code: 'FL-01',
    name: 'GROUND ASSEMBLY LOBBY',
    elevation: '+0.0M',
    detail: 'Exterior muster point · Elevator recall terminus',
    floorIndex: 9,
  },
];

interface LandingBuildingSVGProps {
  calmMode: boolean;
  selectedFloorId?: string;
  onSelectFloor?: (floor: FloorSpec) => void;
}

export const LandingBuildingSVG: React.FC<LandingBuildingSVGProps> = ({
  calmMode,
  selectedFloorId = 'fl-07',
  onSelectFloor,
}) => {
  const [hoveredFloorId, setHoveredFloorId] = useState<string | null>(null);
  const activeId = hoveredFloorId ?? selectedFloorId;
  const activeFloor = TOWER_FLOORS.find((f) => f.id === activeId) ?? TOWER_FLOORS[1];
  const activeY = 104 + activeFloor.floorIndex * 35;

  return (
    <svg
      viewBox="0 0 640 540"
      className="h-full w-full select-none"
      role="img"
      aria-label="Interactive architectural elevation diagram of Meridian Commerce Tower"
    >
      <defs>
        <linearGradient id="inkSkyFade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#121212" />
          <stop offset="100%" stopColor="#0a0a0a" />
        </linearGradient>
        <linearGradient id="terracottaBand" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#cf8047" stopOpacity="0.1" />
          <stop offset="50%" stopColor="#cf8047" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#cf8047" stopOpacity="0.1" />
        </linearGradient>
      </defs>

      <rect x="0" y="0" width="640" height="540" fill="url(#inkSkyFade)" />

      <g stroke="rgba(255, 255, 255, 0.08)" strokeWidth="1">
        <line x1="56" y1="32" x2="56" y2="508" />
        <line x1="584" y1="32" x2="584" y2="508" />
        <line x1="32" y1="490" x2="608" y2="490" stroke="rgba(255, 255, 255, 0.25)" />
        <line x1="120" y1="40" x2="120" y2="490" strokeDasharray="3 5" />
        <line x1="520" y1="40" x2="520" y2="490" strokeDasharray="3 5" />
      </g>

      <g fill="rgba(255, 255, 255, 0.45)" fontSize="9" fontFamily="monospace">
        <text x="16" y="88">EL +42.0M</text>
        <text x="16" y="218" fill="#cf8047">FL-07 +24.5M</text>
        <text x="16" y="346">EL +12.0M</text>
        <text x="16" y="486">DATUM 0.0</text>
      </g>

      <g fill="#0e0e0e" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="1">
        <rect x="74" y="250" width="84" height="240" />
        <rect x="484" y="210" width="82" height="280" />
      </g>

      <g>
        <rect
          x="220"
          y="46"
          width="200"
          height="24"
          fill="#141414"
          stroke="rgba(255, 255, 255, 0.25)"
          strokeWidth="1"
        />
        <line x1="320" y1="22" x2="320" y2="46" stroke="rgba(255, 255, 255, 0.35)" strokeWidth="1" />
        <circle
          cx="320"
          cy="22"
          r="3"
          fill="#cf8047"
          className={calmMode ? '' : 'animate-pulse'}
        />

        <rect
          x="176"
          y="70"
          width="288"
          height="420"
          fill="#101010"
          stroke="rgba(255, 255, 255, 0.32)"
          strokeWidth="1.2"
        />

        <g stroke="rgba(255, 255, 255, 0.1)" strokeWidth="1">
          <line x1="224" y1="70" x2="224" y2="490" />
          <line x1="272" y1="70" x2="272" y2="490" />
          <line x1="368" y1="70" x2="368" y2="490" />
          <line x1="416" y1="70" x2="416" y2="490" />
        </g>

        <rect
          x="284"
          y="70"
          width="72"
          height="420"
          fill="rgba(255, 255, 255, 0.02)"
          stroke="rgba(255, 255, 255, 0.16)"
          strokeDasharray="4 3"
        />
        <rect
          x="424"
          y="70"
          width="34"
          height="420"
          fill="rgba(207, 128, 71, 0.05)"
          stroke="rgba(207, 128, 71, 0.28)"
          strokeWidth="0.9"
        />

        {Array.from({ length: 11 }).map((_, index) => {
          const y = 104 + index * 35;
          const interactiveFloor = TOWER_FLOORS.find((f) => f.floorIndex === index);
          const isActive = activeFloor.floorIndex === index;

          return (
            <g key={index}>
              <line
                x1="176"
                y1={y}
                x2="464"
                y2={y}
                stroke={isActive ? '#cf8047' : 'rgba(255, 255, 255, 0.14)'}
                strokeWidth={isActive ? 1.5 : 1}
              />
              <g fill={isActive ? 'rgba(207, 128, 71, 0.28)' : 'rgba(255, 255, 255, 0.05)'}>
                <rect x="186" y={y - 24} width="28" height="14" />
                <rect x="234" y={y - 24} width="28" height="14" />
                <rect x="378" y={y - 24} width="28" height="14" />
              </g>

              {interactiveFloor && (
                <g
                  role="button"
                  tabIndex={0}
                  aria-label={`Inspect ${interactiveFloor.code}: ${interactiveFloor.name}`}
                  onMouseEnter={() => setHoveredFloorId(interactiveFloor.id)}
                  onMouseLeave={() => setHoveredFloorId(null)}
                  onFocus={() => setHoveredFloorId(interactiveFloor.id)}
                  onBlur={() => setHoveredFloorId(null)}
                  onClick={() => onSelectFloor?.(interactiveFloor)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectFloor?.(interactiveFloor);
                    }
                  }}
                  className="cursor-pointer focus:outline-none"
                >
                  <rect
                    x="176"
                    y={y - 35}
                    width="288"
                    height="35"
                    fill={isActive ? 'url(#terracottaBand)' : 'transparent'}
                    stroke={isActive ? '#cf8047' : 'rgba(255, 255, 255, 0.14)'}
                    strokeWidth={isActive ? 1.2 : 0.6}
                    style={{ transition: calmMode ? 'none' : 'all 180ms ease' }}
                  />
                  <rect
                    x="128"
                    y={y - 25}
                    width="42"
                    height="16"
                    rx="4"
                    fill={isActive ? '#cf8047' : '#181818'}
                    stroke={isActive ? '#cf8047' : 'rgba(255, 255, 255, 0.24)'}
                  />
                  <text
                    x="149"
                    y={y - 14}
                    textAnchor="middle"
                    fill={isActive ? '#0a0a0a' : '#ffffff'}
                    fontSize="8.5"
                    fontWeight="bold"
                    fontFamily="monospace"
                  >
                    {interactiveFloor.code}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        <g style={{ transition: calmMode ? 'none' : 'transform 220ms ease-out' }}>
          <line
            x1="464"
            y1={activeY - 17}
            x2="494"
            y2={activeY - 17}
            stroke="#cf8047"
            strokeWidth="1.2"
          />
          <circle cx="464" cy={activeY - 17} r="3.5" fill="#cf8047" />
          <rect
            x="494"
            y={activeY - 40}
            width="132"
            height="48"
            rx="6"
            fill="#141414"
            stroke="#cf8047"
            strokeWidth="1"
          />
          <text x="502" y={activeY - 24} fill="#cf8047" fontSize="8.5" fontFamily="monospace">
            {activeFloor.code} · {activeFloor.elevation}
          </text>
          <text x="502" y={activeY - 11} fill="#ffffff" fontSize="8" fontFamily="monospace">
            {activeFloor.name.slice(0, 19)}
          </text>
          <text
            x="502"
            y={activeY + 1}
            fill="rgba(255, 255, 255, 0.58)"
            fontSize="7"
            fontFamily="monospace"
          >
            {activeFloor.id === 'fl-07' ? 'ACTIVE SCENARIO' : 'INSPECTING SECTOR'}
          </text>
        </g>

        {!calmMode && (
          <g opacity="0.45" pointerEvents="none">
            <rect x="177" y="174" width="286" height="2" fill="#cf8047">
              <animateTransform
                attributeName="transform"
                type="translate"
                values="0 0; 0 34; 0 0"
                dur="5.5s"
                repeatCount="indefinite"
              />
            </rect>
          </g>
        )}

        <polyline
          points="431,485 451,460 431,435 451,410 431,385 451,360 431,335 451,310 431,285 451,260 431,235 451,210 431,185 451,160 431,135 451,110 431,85"
          fill="none"
          stroke="rgba(207, 128, 71, 0.45)"
          strokeWidth="1.1"
        />
      </g>

      <g fill="rgba(255, 255, 255, 0.45)" fontSize="8.5" fontFamily="monospace">
        <text x="176" y="516">DWG NO: MCT-07-EGRESS // HOVER OR CLICK FLOORS TO INSPECT</text>
        <text x="514" y="516">SCALE 1:250</text>
      </g>
    </svg>
  );
};
