// src/components/common/VerifiedBadge.jsx
//
// Reusable "Verified NGO" badge.
// Renders nothing if isVerified is false/undefined — safe to drop anywhere
// without an if-check at the call site.
//
// Props:
//   isVerified (boolean) - if falsy, renders nothing
//   size       ('sm' | 'md') - controls text and icon size
//   className  (string) - optional extra classes

import { ShieldCheck } from 'lucide-react';

const VerifiedBadge = ({ isVerified, size = 'sm', className = '' }) => {
  if (!isVerified) return null;

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5 gap-1',
    md: 'text-sm px-2.5 py-1 gap-1.5',
  };

  const iconSize = size === 'md' ? 13 : 11;

  return (
    <span
      className={`
        inline-flex items-center rounded-full font-medium
        bg-violet-100 text-violet-800 border border-violet-200
        dark:bg-violet-900/40 dark:text-violet-300 dark:border-violet-700
        ${sizeClasses[size] || sizeClasses.sm}
        ${className}
      `}
    >
      <ShieldCheck
        style={{ width: iconSize, height: iconSize }}
        className="flex-shrink-0"
      />
      Verified NGO
    </span>
  );
};

export default VerifiedBadge;