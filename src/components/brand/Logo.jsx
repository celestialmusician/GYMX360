import { useId } from 'react';
import { MARK, WORD } from './logoPaths.js';

/**
 * GYMX360 logo as vector. `tone="light"` is for dark backgrounds: the navy
 * letters turn white and the lime X stays.
 */
export function LogoWord({ tone = 'auto', className = '' }) {
  return (
    <svg className={`logo logo-word tone-${tone} ${className}`} viewBox="10 14 1212 122" role="img" aria-label="GYMX360">
      <path className="logo-ink" d={WORD.gym} fillRule="evenodd" />
      <path className="logo-x" d={WORD.x} />
      <path className="logo-num" d={WORD.num} fillRule="evenodd" />
    </svg>
  );
}

export function LogoMark({ tone = 'auto', className = '' }) {
  const id = useId();
  return (
    <svg className={`logo logo-mark tone-${tone} ${className}`} viewBox="14 10 1206 474" role="img" aria-label="GX360">
      <defs>
        <linearGradient id={`${id}x`} x1="0.9" y1="0" x2="0.1" y2="1">
          <stop offset="0" stopColor="#a5d42f" />
          <stop offset="1" stopColor="#0a9560" />
        </linearGradient>
        <linearGradient id={`${id}r`} x1="0.3" y1="0" x2="0.6" y2="1">
          <stop offset="0.15" stopColor="#8dc42c" />
          <stop offset="0.6" stopColor="#1c83c4" />
          <stop offset="1" stopColor="#0b57d9" />
        </linearGradient>
      </defs>
      <path className="logo-ink" d={MARK.g} fillRule="evenodd" />
      <path fill={`url(#${id}x)`} d={MARK.x} />
      <path fill={`url(#${id}r)`} d={MARK.ring} />
      <path className="logo-num" d={MARK.arc} />
      <path className="logo-num" d={MARK.num} fillRule="evenodd" />
    </svg>
  );
}

/** Just the G and X, for tight spaces such as the collapsed sidebar. */
export function LogoGX({ tone = 'auto', className = '' }) {
  return (
    <svg className={`logo tone-${tone} ${className}`} viewBox="14 56 912 408" role="img" aria-label="GYMX360">
      <path className="logo-ink" d={MARK.g} fillRule="evenodd" />
      <path className="logo-x" d={MARK.x} />
    </svg>
  );
}
