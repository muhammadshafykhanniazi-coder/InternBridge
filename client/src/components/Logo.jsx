import { useState } from 'react';
import { BRAND } from '../config/brand.js';

// The university logo (client/public/logo.jpg) plus the portal name.
export default function Logo({ size = 'md', showText = true }) {
  const [src, setSrc] = useState('/logo.jpg');
  const box = size === 'lg' ? 'h-14 w-14' : size === 'sm' ? 'h-9 w-9' : 'h-11 w-11';
  return (
    <div className="flex items-center gap-3">
      <img
        src={src}
        alt={src === '/logo.jpg' ? `${BRAND.institution} logo` : ''}
        onError={() => setSrc('/favicon.svg')}
        className={`${box} shrink-0 rounded-full bg-white object-contain p-0.5 ring-2 ring-white/20`}
      />
      {showText && (
        <div className="leading-tight">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-white">{BRAND.institution}</p>
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted">{BRAND.product}</p>
        </div>
      )}
    </div>
  );
}
