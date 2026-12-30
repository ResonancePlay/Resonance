import React from 'react';
import type { SymbolMark } from '../shared/protocol';

interface MarkIconProps {
  symbol: SymbolMark;
  className?: string;
  strokeWidth?: number;
}

export const MarkIcon: React.FC<MarkIconProps> = ({
  symbol,
  className = 'w-14 h-14',
  strokeWidth = 10,
}) => {
  if (symbol === 'X') {
    return (
      <svg
        viewBox="0 0 100 100"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <line
          x1="22"
          y1="22"
          x2="78"
          y2="78"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
        <line
          x1="78"
          y1="22"
          x2="22"
          y2="78"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle
        cx="50"
        cy="50"
        r="30"
        stroke="currentColor"
        strokeWidth={strokeWidth}
      />
    </svg>
  );
};
