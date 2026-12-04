import React from 'react';
import type { DecisionRecord } from '../../types/simulation';

interface IncidentPathSVGProps {
  decisions: DecisionRecord[];
  inactivityFailure: boolean;
  selectedDecisionId?: string | null;
  onSelectDecision?: (decisionId: string) => void;
}

const NODE_POSITIONS: Record<string, { x: number; y: number; label: string }> = {
  SILENCE_WINDOW: { x: 118, y: 112, label: '01 · SILENCE' },
  'node-anomaly-active': { x: 274, y: 112, label: '02 · RISER 07-B' },
  'node-anomaly-delayed': { x: 274, y: 112, label: '02 · RISER 07-B' },
  'node-authority-briefing': { x: 446, y: 112, label: '03 · AUTHORITY' },
  'node-convergence-lobby': { x: 618, y: 112, label: '04 · LOBBY' },
  'node-egress-threshold': { x: 774, y: 112, label: '05 · STAIRWELL B' },
};

export const IncidentPathSVG: React.FC<IncidentPathSVGProps> = ({
  decisions,
  inactivityFailure,
  selectedDecisionId = null,
  onSelectDecision,
}) => {
  const maxLatency = Math.max(15, ...decisions.map((d) => d.responseLatencySeconds));

  return (
    <svg
      viewBox="0 0 880 230"
      className="h-auto w-full select-none"
      role="img"
      aria-label="Interactive architectural path and decision latency reconstruction across Floor 07"
    >
      <rect x="0" y="0" width="880" height="230" rx="16" fill="#0a0a0a" />
      <g stroke="rgba(255, 255, 255, 0.08)" strokeWidth="1">
        <line x1="40" y1="24" x2="840" y2="24" />
        <line x1="40" y1="158" x2="840" y2="158" />
        <line x1="196" y1="24" x2="196" y2="158" strokeDasharray="3 4" />
        <line x1="360" y1="24" x2="360" y2="158" strokeDasharray="3 4" />
        <line x1="532" y1="24" x2="532" y2="158" strokeDasharray="3 4" />
        <line x1="700" y1="24" x2="700" y2="158" strokeDasharray="3 4" />
      </g>

      {[
        { x: 48, w: 140, title: 'ZONE A · DESKS' },
        { x: 204, w: 148, title: 'ZONE B · RISER 07-B' },
        { x: 368, w: 156, title: 'ZONE C · BRIEFING' },
        { x: 540, w: 152, title: 'ZONE C · ELEVATOR BANK' },
        { x: 708, w: 124, title: 'ZONE D · STAIRWELL B' },
      ].map((zone) => (
        <g key={zone.title}>
          <rect
            x={zone.x}
            y="34"
            width={zone.w}
            height="112"
            rx="8"
            fill="rgba(255, 255, 255, 0.025)"
            stroke="rgba(255, 255, 255, 0.14)"
          />
          <text
            x={zone.x + 8}
            y="50"
            fill="rgba(255, 255, 255, 0.5)"
            fontSize="8.5"
            fontFamily="monospace"
          >
            {zone.title}
          </text>
        </g>
      ))}

      <line
        x1="118"
        y1="112"
        x2="774"
        y2="112"
        stroke="rgba(207, 128, 71, 0.45)"
        strokeWidth="1.5"
        strokeDasharray="5 4"
      />

      {decisions.map((decision, idx) => {
        const pos = NODE_POSITIONS[decision.nodeId] ?? {
          x: 118 + idx * 164,
          y: 112,
          label: `STEP ${idx + 1}`,
        };

        const isSelected = selectedDecisionId === decision.decisionId;
        const strokeColor = decision.isProactiveSafetyAction ? '#ffffff' : '#cf8047';

        const barHeight = Math.max(
          8,
          Math.min(36, Math.round((decision.responseLatencySeconds / maxLatency) * 36)),
        );

        return (
          <g
            key={decision.decisionId}
            role="button"
            tabIndex={0}
            aria-label={`Focus step ${idx + 1}: ${decision.selectedOptionLabel}`}
            onClick={() => onSelectDecision?.(decision.decisionId)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectDecision?.(decision.decisionId);
              }
            }}
            className="cursor-pointer focus:outline-none"
          >
            {isSelected && (
              <circle
                cx={pos.x}
                cy={pos.y}
                r="17"
                fill="none"
                stroke="#cf8047"
                strokeWidth="1.2"
              />
            )}
            <circle
              cx={pos.x}
              cy={pos.y}
              r="11.5"
              fill={isSelected ? '#cf8047' : '#141414'}
              stroke={strokeColor}
              strokeWidth="1.8"
            />
            <text
              x={pos.x}
              y={pos.y + 3.5}
              textAnchor="middle"
              fill={isSelected ? '#0a0a0a' : strokeColor}
              fontSize="9"
              fontWeight="bold"
              fontFamily="monospace"
            >
              0{idx + 1}
            </text>
            <text
              x={pos.x}
              y={pos.y - 20}
              textAnchor="middle"
              fill={isSelected ? '#cf8047' : 'rgba(255,255,255,0.72)'}
              fontSize="8"
              fontFamily="monospace"
            >
              {pos.label}
            </text>

            <rect
              x={pos.x - 12}
              y={170}
              width="24"
              height={barHeight}
              rx="4"
              fill={strokeColor}
              fillOpacity={isSelected ? 0.95 : 0.72}
            />
            <text
              x={pos.x}
              y={170 + barHeight + 12}
              textAnchor="middle"
              fill="rgba(255,255,255,0.85)"
              fontSize="8.5"
              fontFamily="monospace"
            >
              {decision.responseLatencySeconds.toFixed(1)}s
            </text>
          </g>
        );
      })}

      <g fontSize="8" fontFamily="monospace" fill="rgba(255,255,255,0.52)">
        <text x="48" y="218">
          SILENCE STATUS: {inactivityFailure ? '15.0s INACTIVE' : 'PROACTIVE ENTRY'} // CLICK ANY
          NODE TO INSPECT STEP
        </text>
        <text x="646" y="218">
          WHITE: PROACTIVE · AMBER/CORAL: HESITATION / DEVIATION
        </text>
      </g>
    </svg>
  );
};
