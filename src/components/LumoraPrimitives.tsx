import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight } from 'lucide-react';

export const LogoMark: React.FC<{ className?: string }> = ({ className = 'h-[1em] w-[1em]' }) => (
  <svg
    viewBox="0 0 48 48"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M24 2c2.2 13.8 7.9 19.6 22 22-14.1 2.4-19.8 8.2-22 22-2.2-13.8-7.9-19.6-22-22 14.1-2.4 19.8-8.2 22-22Z" />
  </svg>
);

interface PillButtonProps {
  children: React.ReactNode;
  variant?: 'dark' | 'light' | 'outline';
  withArrow?: boolean;
  arrow?: 'right' | 'up-right';
  onClick?: () => void;
  type?: 'button' | 'submit';
  calmMode?: boolean;
  className?: string;
  ariaLabel?: string;
}

export const PillButton: React.FC<PillButtonProps> = ({
  children,
  variant = 'dark',
  withArrow = true,
  arrow = 'right',
  onClick,
  type = 'button',
  calmMode = false,
  className = '',
  ariaLabel,
}) => {
  const variantClasses =
    variant === 'dark'
      ? 'bg-[#0a0a0a] text-[#ffffff] hover:bg-[#1a1a1a]'
      : variant === 'light'
        ? 'bg-[#f1f0ee] text-[#111111] hover:bg-[#e3e2df]'
        : 'border border-[#e6e5e2] bg-transparent text-[#111111] hover:bg-[#f1f0ee]';

  const badgeClasses =
    variant === 'dark' ? 'bg-[#ffffff] text-[#0a0a0a]' : 'bg-[#0a0a0a] text-[#ffffff]';

  const paddingClasses = withArrow ? 'py-1.5 pl-6 pr-1.5' : 'py-3.5 px-7';

  return (
    <motion.button
      type={type}
      onClick={onClick}
      aria-label={ariaLabel}
      whileHover={calmMode ? undefined : { scale: 1.04 }}
      whileTap={calmMode ? undefined : { scale: 0.98 }}
      transition={calmMode ? { duration: 0 } : { type: 'spring', stiffness: 320, damping: 18 }}
      className={`group inline-flex items-center gap-3 rounded-full text-sm font-medium cursor-pointer ${paddingClasses} ${variantClasses} ${className}`}
    >
      <span>{children}</span>
      {withArrow && (
        <span
          aria-hidden="true"
          className={`grid h-9 w-9 place-items-center rounded-full text-base ${badgeClasses}`}
        >
          {arrow === 'up-right' ? (
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-[2px] group-hover:-translate-y-[2px]" />
          ) : (
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-[3px]" />
          )}
        </span>
      )}
    </motion.button>
  );
};

export const Eyebrow: React.FC<{
  children: React.ReactNode;
  tone?: 'dark' | 'light';
  className?: string;
}> = ({ children, tone = 'dark', className = '' }) => (
  <div
    className={`inline-flex items-center gap-2 text-sm font-medium ${
      tone === 'light' ? 'text-white/70' : 'text-[#111111]/70'
    } ${className}`}
  >
    <span
      aria-hidden="true"
      className={`h-1.5 w-1.5 rounded-full ${
        tone === 'light' ? 'bg-white/60' : 'bg-[#111111]/50'
      }`}
    />
    <span>{children}</span>
  </div>
);

export const TagChip: React.FC<{
  children: React.ReactNode;
  tone?: 'light' | 'dark';
}> = ({ children, tone = 'light' }) => (
  <span
    className={`inline-flex rounded-full border px-4 py-1.5 text-xs sm:text-sm ${
      tone === 'light'
        ? 'border-white/25 text-white'
        : 'border-[#e6e5e2] text-[#111111]/80'
    }`}
  >
    {children}
  </span>
);
