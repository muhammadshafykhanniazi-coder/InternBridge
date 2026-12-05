import { useState } from 'react';
import { BRAND } from '../config/brand.js';

// The university logo plus the portal name.
// Put the logo file at client/public/logo.png. Until it is there, a simple placeholder mark is shown.
export default function Logo({ light = false, compact = false }) {
  const [src, setSrc] = useState('/logo.png');
  return (
    <div className="flex items-center gap-2.5">
      <img
        src={src}
        alt={src === '/logo.png' ? `${BRAND.institution} logo` : ''}
        onError={() => setSrc('/favicon.svg')}
        className="h-10 w-10 shrink-0 object-contain"
      />
      <div className="leading-tight">
        <p className={`text-[11px] font-semibold uppercase tracking-wide ${light ? 'text-brand-100' : 'text-slate-500'}`}>{BRAND.institution}</p>
        <p className={`${compact ? 'text-sm' : 'text-base'} font-bold ${light ? 'text-white' : 'text-slate-900'}`}>{BRAND.product}</p>
      </div>
    </div>
  );
}
