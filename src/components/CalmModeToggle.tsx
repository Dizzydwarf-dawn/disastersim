import React from 'react';
import { motion } from 'framer-motion';
import { Eye, EyeOff } from 'lucide-react';

interface CalmModeToggleProps {
  calmMode: boolean;
  onToggle: () => void;
  compact?: boolean;
}

export const CalmModeToggle: React.FC<CalmModeToggleProps> = ({
  calmMode,
  onToggle,
  compact = false,
}) => {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={calmMode}
      aria-label={calmMode ? 'Disable Calm Mode' : 'Enable Calm Mode'}
      className={`group inline-flex items-center gap-2 rounded-[0.875rem] border px-3 py-1.5 text-xs font-medium uppercase tracking-wider cursor-pointer ${
        calmMode
          ? 'border-[#b15f2c] bg-[#0a0a0a] text-white'
          : 'border-[#e6e5e2] bg-white/75 text-[#111111]/75 hover:border-[#111111]/30 hover:text-[#111111]'
      }`}
    >
      {calmMode ? (
        <EyeOff className="h-3.5 w-3.5 text-[#cf8047]" aria-hidden="true" />
      ) : (
        <Eye className="h-3.5 w-3.5 text-[#111111]/60 group-hover:text-[#b15f2c]" aria-hidden="true" />
      )}
      <span>
        {compact ? (calmMode ? 'Calm: ON' : 'Calm: OFF') : calmMode ? 'Calm Mode: ON' : 'Calm Mode'}
      </span>

      <span
        aria-hidden="true"
        className={`relative inline-flex h-3.5 w-7 items-center rounded-full p-0.5 ${
          calmMode ? 'bg-[#cf8047]/30' : 'bg-[#e3e2df]'
        }`}
      >
        <motion.span
          layout={!calmMode}
          transition={calmMode ? { duration: 0 } : { type: 'spring', stiffness: 450, damping: 30 }}
          className={`h-2.5 w-2.5 rounded-full ${
            calmMode ? 'ml-auto bg-[#cf8047]' : 'mr-auto bg-[#111111]/60'
          }`}
        />
      </span>
    </button>
  );
};
