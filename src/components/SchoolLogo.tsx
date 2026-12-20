import React from 'react';

interface SchoolLogoProps {
  size?: number;
  variant?: 'navy' | 'light';
  className?: string;
}

export const SchoolLogo: React.FC<SchoolLogoProps> = ({
  size = 44,
  variant = 'navy',
  className = '',
}) => {
  const isOnDark = variant === 'light';

  return (
    <div
      style={{ width: size, height: size }}
      className={`inline-flex items-center justify-center shrink-0 overflow-hidden ${
        isOnDark ? 'bg-white rounded-xl p-1 shadow-sm' : 'rounded-lg'
      } ${className}`}
    >
      <img
        src="/assets/aistudio/LOGO_SPENTA_5a1d7aa0.png"
        alt="Logo SMP Negeri 3 Kota Cirebon"
        className="w-full h-full object-contain"
        draggable={false}
      />
    </div>
  );
};
