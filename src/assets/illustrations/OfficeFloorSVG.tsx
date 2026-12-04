import React, { useState } from 'react';
import type {
  EnvironmentalConditions,
  InteractiveObject,
  SceneLocation,
  SimulationPhase,
} from '../../types/simulation';

interface OfficeFloorSVGProps {
  location: SceneLocation;
  highlightedZone?: SceneLocation | null;
  conditions: EnvironmentalConditions;
  selectedObjectId: string | null;
  inspectedObjectIds: string[];
  phase: SimulationPhase;
  interactiveObjects: InteractiveObject[];
  onSelectObject: (objectId: string) => void;
  calmMode: boolean;
}

const LOCATION_FOCUS_LABELS: Record<SceneLocation, { x: number; y: number; title: string }> = {
  north_wing_desks: { x: 215, y: 120, title: 'ZONE A // NORTH OPERATIONS DESKS' },
  utility_corridor: { x: 465, y: 120, title: 'ZONE B // UTILITY RISER 07-B' },
  central_lobby: { x: 645, y: 120, title: 'ZONE C // CENTRAL ELEVATOR LOBBY' },
  stairwell_b: { x: 825, y: 120, title: 'ZONE D // PRESSURIZED STAIRWELL B' },
};

export const OfficeFloorSVG: React.FC<OfficeFloorSVGProps> = ({
  location,
  highlightedZone = null,
  conditions,
  selectedObjectId,
  inspectedObjectIds,
  phase,
  interactiveObjects,
  onSelectObject,
  calmMode,
}) => {
  const [hoveredObjectId, setHoveredObjectId] = useState<string | null>(null);
  const isTerracottaAlert = conditions.lightingMode === 'emergency_amber';
  const isFlicker = conditions.lightingMode === 'flicker' && !calmMode;
  const smokeAlpha = Math.min(0.76, Math.max(0.05, conditions.smokeDensity * 0.85));

  const effectiveFocusZone = highlightedZone ?? location;

  const cameraShift = calmMode
    ? 'translate(0, 0) scale(1)'
    : effectiveFocusZone === 'north_wing_desks'
      ? 'translate(8, 0) scale(1.01)'
      : effectiveFocusZone === 'utility_corridor'
        ? 'translate(-4, 0) scale(1.015)'
        : effectiveFocusZone === 'central_lobby'
          ? 'translate(-10, 0) scale(1.015)'
          : 'translate(-16, 0) scale(1.02)';

  return (
    <svg
      viewBox="0 0 960 520"
      className="h-full w-full select-none"
      role="img"
      aria-label="Interactive architectural cutaway of Floor 07 North Operations Wing"
    >
      <defs>
        <radialGradient id="inkCeilingGlow" cx="50%" cy="35%" r="60%">
          <stop
            offset="0%"
            stopColor={isTerracottaAlert ? '#cf8047' : '#ffffff'}
            stopOpacity={isTerracottaAlert ? 0.16 : 0.07}
          />
          <stop offset="100%" stopColor="#0a0a0a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="terracottaSmokePlume" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={smokeAlpha * 0.5} />
          <stop offset="50%" stopColor="#cf8047" stopOpacity={smokeAlpha * 0.25} />
          <stop offset="100%" stopColor="#0a0a0a" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="stairwellTerracotta" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#cf8047" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#141414" stopOpacity="0.95" />
        </linearGradient>
      </defs>

      <rect x="0" y="0" width="960" height="520" fill="#0a0a0a" />
      <rect x="0" y="0" width="960" height="520" fill="url(#inkCeilingGlow)" />

      <g stroke="rgba(255, 255, 255, 0.05)" strokeWidth="1">
        {Array.from({ length: 19 }).map((_, i) => (
          <line key={`v-${i}`} x1={(i + 1) * 48} y1="24" x2={(i + 1) * 48} y2="496" />
        ))}
        {Array.from({ length: 9 }).map((_, i) => (
          <line key={`h-${i}`} x1="24" y1={(i + 1) * 52} x2="936" y2={(i + 1) * 52} />
        ))}
      </g>

      <g
        transform={cameraShift}
        style={{ transition: calmMode ? 'none' : 'transform 650ms ease-out' }}
      >
        <rect
          x="48"
          y="64"
          width="864"
          height="392"
          fill="#111111"
          stroke="rgba(255, 255, 255, 0.28)"
          strokeWidth="1.5"
        />

        {/* Zone 1: North Wing Workstations */}
        <g>
          <rect
            x="48"
            y="64"
            width="340"
            height="392"
            fill={
              highlightedZone === 'north_wing_desks'
                ? 'rgba(207, 128, 71, 0.09)'
                : location === 'north_wing_desks'
                  ? 'rgba(255, 255, 255, 0.03)'
                  : 'transparent'
            }
            stroke={
              highlightedZone === 'north_wing_desks' ? '#cf8047' : 'rgba(255, 255, 255, 0.14)'
            }
            style={{ transition: calmMode ? 'none' : 'fill 200ms ease, stroke 200ms ease' }}
          />
          <text
            x="64"
            y="88"
            fill={
              highlightedZone === 'north_wing_desks' ? '#cf8047' : 'rgba(255, 255, 255, 0.5)'
            }
            fontSize="10"
            fontFamily="monospace"
          >
            07-A // NORTH OPERATIONS WORKSTATIONS
          </text>

          {[
            { x: 90, y: 205 },
            { x: 225, y: 205 },
            { x: 90, y: 315 },
            { x: 225, y: 315 },
          ].map((desk, idx) => (
            <g key={idx}>
              <rect
                x={desk.x}
                y={desk.y}
                width="104"
                height="46"
                fill="#171717"
                stroke="rgba(255, 255, 255, 0.2)"
                strokeWidth="1"
              />
              <rect
                x={desk.x + 14}
                y={desk.y + 10}
                width="26"
                height="6"
                fill="rgba(207, 128, 71, 0.45)"
              />
              <rect
                x={desk.x + 56}
                y={desk.y + 10}
                width="26"
                height="6"
                fill="rgba(255, 255, 255, 0.2)"
              />
              <circle
                cx={desk.x + 28}
                cy={desk.y + 34}
                r="7"
                fill="#202020"
                stroke="rgba(255, 255, 255, 0.3)"
              />
              <circle
                cx={desk.x + 74}
                cy={desk.y + 34}
                r="7"
                fill="#202020"
                stroke="rgba(255, 255, 255, 0.3)"
              />
            </g>
          ))}

          <rect
            x="185"
            y="148"
            width="24"
            height="24"
            fill="#1e1e1e"
            stroke="rgba(255, 255, 255, 0.38)"
          />
          <text
            x="172"
            y="138"
            fill="rgba(255, 255, 255, 0.42)"
            fontSize="8.5"
            fontFamily="monospace"
          >
            PILLAR B4
          </text>
        </g>

        {/* Zone 2: Utility Corridor & Electrical Riser 07-B */}
        <g>
          <rect
            x="388"
            y="64"
            width="168"
            height="392"
            fill={
              highlightedZone === 'utility_corridor'
                ? 'rgba(207, 128, 71, 0.09)'
                : location === 'utility_corridor'
                  ? 'rgba(207, 128, 71, 0.035)'
                  : '#0e0e0e'
            }
            stroke={
              highlightedZone === 'utility_corridor' ? '#cf8047' : 'rgba(255, 255, 255, 0.16)'
            }
            style={{ transition: calmMode ? 'none' : 'fill 200ms ease, stroke 200ms ease' }}
          />
          <text
            x="402"
            y="88"
            fill={
              highlightedZone === 'utility_corridor' ? '#cf8047' : 'rgba(255, 255, 255, 0.5)'
            }
            fontSize="10"
            fontFamily="monospace"
          >
            07-B // UTILITY RISER
          </text>

          <rect
            x="412"
            y="112"
            width="118"
            height="86"
            fill="#161616"
            stroke={conditions.airQualityWarning ? '#cf8047' : 'rgba(255, 255, 255, 0.28)'}
            strokeWidth="1.2"
          />
          <line x1="412" y1="112" x2="530" y2="198" stroke="rgba(255, 255, 255, 0.08)" />
          <line x1="530" y1="112" x2="412" y2="198" stroke="rgba(255, 255, 255, 0.08)" />
          <text
            x="426"
            y="150"
            fill={conditions.airQualityWarning ? '#cf8047' : 'rgba(255, 255, 255, 0.6)'}
            fontSize="9.5"
            fontFamily="monospace"
          >
            RISER CLOSET 07-B
          </text>
          <text
            x="426"
            y="166"
            fill="rgba(255, 255, 255, 0.38)"
            fontSize="8"
            fontFamily="monospace"
          >
            HVAC + HV CONDUIT
          </text>

          <rect
            x="442"
            y="246"
            width="58"
            height="8"
            fill={isTerracottaAlert ? '#cf8047' : '#ffffff'}
            opacity={isFlicker ? 0.48 : 0.8}
          >
            {isFlicker && (
              <animate
                attributeName="opacity"
                values="0.85;0.25;0.78;0.2;0.85"
                dur="2.4s"
                repeatCount="indefinite"
              />
            )}
          </rect>
          <text
            x="434"
            y="272"
            fill="rgba(255, 255, 255, 0.38)"
            fontSize="8"
            fontFamily="monospace"
          >
            LUMINAIRE B2
          </text>
        </g>

        {/* Zone 3: Central Elevator Bank & Corridor Junction */}
        <g>
          <rect
            x="556"
            y="64"
            width="196"
            height="392"
            fill={
              highlightedZone === 'central_lobby'
                ? 'rgba(207, 128, 71, 0.09)'
                : location === 'central_lobby'
                  ? 'rgba(207, 128, 71, 0.035)'
                  : '#0e0e0e'
            }
            stroke={
              highlightedZone === 'central_lobby' ? '#cf8047' : 'rgba(255, 255, 255, 0.16)'
            }
            style={{ transition: calmMode ? 'none' : 'fill 200ms ease, stroke 200ms ease' }}
          />
          <text
            x="570"
            y="88"
            fill={highlightedZone === 'central_lobby' ? '#cf8047' : 'rgba(255, 255, 255, 0.5)'}
            fontSize="10"
            fontFamily="monospace"
          >
            07-C // CENTRAL JUNCTION
          </text>

          {[580, 658].map((ex, i) => (
            <g key={ex}>
              <rect
                x={ex}
                y="112"
                width="64"
                height="72"
                fill="#161616"
                stroke={conditions.elevatorLocked ? '#cf8047' : 'rgba(255, 255, 255, 0.28)'}
                strokeWidth="1.2"
              />
              <line x1={ex} y1="112" x2={ex + 64} y2="184" stroke="rgba(255, 255, 255, 0.12)" />
              <line x1={ex + 64} y1="112" x2={ex} y2="184" stroke="rgba(255, 255, 255, 0.12)" />
              <text
                x={ex + 12}
                y="152"
                fill={conditions.elevatorLocked ? '#cf8047' : 'rgba(255, 255, 255, 0.55)'}
                fontSize="9"
                fontFamily="monospace"
              >
                LIFT 0{i + 1}
              </text>
            </g>
          ))}

          {conditions.elevatorLocked && (
            <g>
              <rect
                x="580"
                y="194"
                width="142"
                height="20"
                fill="rgba(207, 128, 71, 0.18)"
                stroke="#cf8047"
                strokeWidth="1"
              />
              <text x="592" y="207" fill="#ffffff" fontSize="8.5" fontFamily="monospace">
                FIRE RECALL ACTIVE
              </text>
            </g>
          )}

          <path
            d="M 388 308 L 752 308"
            stroke="rgba(255, 255, 255, 0.18)"
            strokeWidth="1.5"
            strokeDasharray="6 6"
          />
          <text
            x="568"
            y="328"
            fill="rgba(255, 255, 255, 0.42)"
            fontSize="8.5"
            fontFamily="monospace"
          >
            MAIN EASTBOUND EGRESS CORRIDOR →
          </text>
        </g>

        {/* Zone 4: Protected Stairwell B Core */}
        <g>
          <rect
            x="752"
            y="64"
            width="160"
            height="392"
            fill={
              highlightedZone === 'stairwell_b'
                ? 'rgba(207, 128, 71, 0.16)'
                : 'url(#stairwellTerracotta)'
            }
            stroke={
              highlightedZone === 'stairwell_b' || location === 'stairwell_b'
                ? '#cf8047'
                : 'rgba(207, 128, 71, 0.42)'
            }
            strokeWidth="1.5"
            style={{ transition: calmMode ? 'none' : 'fill 200ms ease, stroke 200ms ease' }}
          />
          <text x="768" y="88" fill="#cf8047" fontSize="10" fontFamily="monospace">
            07-D // STAIRWELL B
          </text>

          <g stroke="rgba(207, 128, 71, 0.45)" strokeWidth="1" fill="none">
            {Array.from({ length: 10 }).map((_, idx) => (
              <line key={idx} x1="774" y1={124 + idx * 14} x2="890" y2={124 + idx * 14} />
            ))}
            <rect x="774" y="114" width="116" height="148" stroke="rgba(207, 128, 71, 0.55)" />
          </g>

          <rect x="748" y="286" width="8" height="48" fill="#cf8047" />
          <text x="776" y="286" fill="#ffffff" fontSize="9" fontFamily="monospace">
            FIRE-RATED EXIT
          </text>
          <text
            x="776"
            y="300"
            fill="rgba(255, 255, 255, 0.55)"
            fontSize="8"
            fontFamily="monospace"
          >
            PRESSURIZED SHAFT
          </text>
        </g>

        {conditions.smokeDensity > 0.08 && (
          <g pointerEvents="none">
            <ellipse
              cx="490"
              cy="220"
              rx={130 + conditions.smokeDensity * 180}
              ry={75 + conditions.smokeDensity * 90}
              fill="url(#terracottaSmokePlume)"
            >
              {!calmMode && (
                <animate
                  attributeName="rx"
                  values={`${130 + conditions.smokeDensity * 170};${148 + conditions.smokeDensity * 188};${130 + conditions.smokeDensity * 170}`}
                  dur="9s"
                  repeatCount="indefinite"
                />
              )}
            </ellipse>
          </g>
        )}

        {(() => {
          const focus = LOCATION_FOCUS_LABELS[effectiveFocusZone];
          return (
            <g pointerEvents="none">
              <rect
                x={focus.x - 135}
                y={focus.y + 340}
                width="270"
                height="24"
                rx="12"
                fill="#0a0a0a"
                stroke="#cf8047"
                strokeWidth="1"
              />
              <text
                x={focus.x}
                y={focus.y + 356}
                textAnchor="middle"
                fill="#cf8047"
                fontSize="9"
                fontFamily="monospace"
              >
                {focus.title}
              </text>
            </g>
          );
        })()}

        {interactiveObjects.map((obj) => {
          const isAvailable = obj.availableInPhases.includes(phase);
          const isSelected = selectedObjectId === obj.id;
          const isHovered = hoveredObjectId === obj.id;
          const isInspected = inspectedObjectIds.includes(obj.id);
          const cx = (obj.xPercent / 100) * 960;
          const cy = (obj.yPercent / 100) * 520;

          if (!isAvailable) return null;

          const bracketOffset = isHovered || isSelected ? 19 : 15;

          return (
            <g
              key={obj.id}
              transform={`translate(${cx}, ${cy})`}
              role="button"
              tabIndex={0}
              aria-label={obj.label}
              onMouseEnter={() => setHoveredObjectId(obj.id)}
              onMouseLeave={() => setHoveredObjectId(null)}
              onFocus={() => setHoveredObjectId(obj.id)}
              onBlur={() => setHoveredObjectId(null)}
              onClick={() => onSelectObject(obj.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectObject(obj.id);
                }
              }}
              className="cursor-pointer focus:outline-none"
            >
              {!calmMode && !isInspected && (
                <circle
                  cx="0"
                  cy="0"
                  r="18"
                  fill="none"
                  stroke="#cf8047"
                  strokeWidth="1.2"
                  opacity="0.55"
                >
                  <animate
                    attributeName="r"
                    values="14;25;14"
                    dur="2.8s"
                    repeatCount="indefinite"
                  />
                  <animate
                    attributeName="opacity"
                    values="0.6;0.08;0.6"
                    dur="2.8s"
                    repeatCount="indefinite"
                  />
                </circle>
              )}

              <g
                stroke={isSelected || isHovered ? '#cf8047' : '#ffffff'}
                strokeWidth="1.3"
                fill="none"
                style={{ transition: calmMode ? 'none' : 'all 160ms ease-out' }}
              >
                <polyline points={`${-bracketOffset},${-bracketOffset + 5} ${-bracketOffset},${-bracketOffset} ${-bracketOffset + 5},${-bracketOffset}`} />
                <polyline points={`${bracketOffset - 5},${-bracketOffset} ${bracketOffset},${-bracketOffset} ${bracketOffset},${-bracketOffset + 5}`} />
                <polyline points={`${-bracketOffset},${bracketOffset - 5} ${-bracketOffset},${bracketOffset} ${-bracketOffset + 5},${bracketOffset}`} />
                <polyline points={`${bracketOffset - 5},${bracketOffset} ${bracketOffset},${bracketOffset} ${bracketOffset},${bracketOffset - 5}`} />
              </g>

              <circle
                cx="0"
                cy="0"
                r={isHovered || isSelected ? 14 : 12}
                fill={isSelected ? '#cf8047' : '#141414'}
                stroke={isSelected ? '#ffffff' : isHovered ? '#cf8047' : isInspected ? 'rgba(255,255,255,0.65)' : '#cf8047'}
                strokeWidth="1.6"
                style={{ transition: calmMode ? 'none' : 'all 160ms ease-out' }}
              />
              <circle cx="0" cy="0" r="3.5" fill={isSelected ? '#0a0a0a' : '#cf8047'} />

              {isHovered && (
                <g transform="translate(0, -34)">
                  <rect x="-54" y="-12" width="108" height="18" rx="9" fill="#cf8047" />
                  <text
                    x="0"
                    y="0"
                    textAnchor="middle"
                    fill="#0a0a0a"
                    fontSize="8"
                    fontWeight="bold"
                    fontFamily="monospace"
                  >
                    INSPECT · {obj.telemetryTag.split(' ')[0]}
                  </text>
                </g>
              )}

              <rect
                x="-64"
                y="20"
                width="128"
                height="20"
                rx="10"
                fill="#0a0a0a"
                fillOpacity="0.95"
                stroke={isSelected || isHovered ? '#cf8047' : 'rgba(255, 255, 255, 0.25)'}
                strokeWidth="1"
              />
              <text
                x="0"
                y="33"
                textAnchor="middle"
                fill={isSelected || isHovered ? '#cf8047' : '#ffffff'}
                fontSize="8.5"
                fontFamily="monospace"
              >
                {obj.shortLabel.toUpperCase()}
              </text>
            </g>
          );
        })}
      </g>

      <g fill="rgba(255, 255, 255, 0.48)" fontSize="8.5" fontFamily="monospace">
        <text x="48" y="484">
          DWG FL-07 // VISIBILITY: {Math.round(conditions.visibility * 100)}% // ALARM:{' '}
          {conditions.alarmState.toUpperCase()}
        </text>
        <text x="676" y="484">
          HOVER OR CLICK MARKERS TO INSPECT
        </text>
      </g>
    </svg>
  );
};
