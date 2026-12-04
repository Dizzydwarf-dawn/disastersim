import React from 'react';
import { MessageSquare } from 'lucide-react';
import type { DialogueTurn } from '../types/simulation';
import { CharacterPortraitSVG } from '../assets/illustrations/CharacterPortraitSVG';

interface DialoguePanelProps {
  dialogue: DialogueTurn;
  calmMode?: boolean;
}

export const DialoguePanel: React.FC<DialoguePanelProps> = ({ dialogue, calmMode = false }) => {
  return (
    <section
      aria-label={`Dialogue from ${dialogue.speakerName}`}
      className="rounded-[1.25rem] bg-[#0a0a0a] p-4 text-white ring-1 ring-white/10"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-telemetry uppercase tracking-[0.14em] text-[#cf8047]">
          <MessageSquare className="h-3 w-3" aria-hidden="true" />
          FICTIONAL CHARACTER DIALOGUE · IN-SCENARIO
        </span>
        <span className="text-[10px] font-telemetry uppercase tracking-wider text-white/50">
          {dialogue.toneLabel}
        </span>
      </div>

      <div className="flex items-start gap-3.5">
        <CharacterPortraitSVG
          role={dialogue.role}
          name={dialogue.speakerName}
          calmMode={calmMode}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <h3 className="text-sm font-semibold text-white">{dialogue.speakerName}</h3>
            <span className="text-[11px] text-white/55">{dialogue.speakerTitle}</span>
          </div>
          <p className="mt-1.5 text-[15px] leading-relaxed text-white/90">{dialogue.line}</p>
        </div>
      </div>
    </section>
  );
};
