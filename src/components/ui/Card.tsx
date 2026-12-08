import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const PAD_MAP = {
  none: '',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
};

export const Card: React.FC<CardProps> = ({ children, className = '', padding = 'md' }) => {
  return (
    <div
      className={`bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] rounded-xl transition-colors duration-150 ${PAD_MAP[padding]} ${className}`}
    >
      {children}
    </div>
  );
};
