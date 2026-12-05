import React from 'react';

interface BrandNameProps {
  /** Render as uppercase KAMPUSMART with highlighted S */
  uppercase?: boolean;
  /** Additional classes for the outer wrapper */
  className?: string;
  /** Optional override classes for the highlighted S letter */
  sClassName?: string;
}

/**
 * Reusable KampusMart wordmark.
 * Visually highlights only the shared letter "s" / "S" (Kampus + Smart):
 * - Light mode: golden yellow (#E8CE80)
 * - Dark mode: signature lime green (#C6DE41)
 */
export const BrandName: React.FC<BrandNameProps> = ({
  uppercase = false,
  className = '',
  sClassName = '',
}) => {
  const prefix = uppercase ? 'KAMPU' : 'Kampu';
  const sharedS = uppercase ? 'S' : 's';
  const suffix = uppercase ? 'MART' : 'Mart';

  return (
    <span className={`inline-block ${className}`}>
      {prefix}
      <span className={`text-[#E8CE80] dark:text-[#C6DE41] ${sClassName}`}>
        {sharedS}
      </span>
      {suffix}
    </span>
  );
};

export default BrandName;
