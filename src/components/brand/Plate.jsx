import { memo, useId } from 'react';

/** A competition weight plate, face on. It is the 360 ring of the logo made solid. */
export const Plate = memo(function Plate({ className = '', weight = '20' }) {
  const id = useId();
  const u = (n) => `url(#${id}${n})`;
  return (
    <svg className={`plate ${className}`} viewBox="0 0 600 600" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}a`} cx="0.36" cy="0.28" r="0.85">
          <stop offset="0" stopColor="#2f7bff" />
          <stop offset="0.5" stopColor="#0b57d9" />
          <stop offset="1" stopColor="#04307f" />
        </radialGradient>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0a4cc4" />
          <stop offset="1" stopColor="#1d6cf5" />
        </linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.45" stopColor="#8f9cc4" />
          <stop offset="0.6" stopColor="#dfe5f5" />
          <stop offset="1" stopColor="#5f6c98" />
        </linearGradient>
        <path id={`${id}t`} d="M300 300m-207 0a207 207 0 1 1 414 0a207 207 0 1 1 -414 0" />
      </defs>
      <circle cx="300" cy="300" r="296" fill={u('a')} />
      <circle cx="300" cy="300" r="288" fill="none" stroke="#fff" strokeOpacity="0.16" strokeWidth="2" />
      <circle cx="300" cy="300" r="262" fill="none" stroke="#a5d42f" strokeWidth="5" />
      <g className="plate-text" fill="#fff" fontSize="58">
        <text><textPath href={`#${id}t`} startOffset="25%" textAnchor="middle">GYM<tspan fill="#a5d42f">X</tspan>360</textPath></text>
        <text><textPath href={`#${id}t`} startOffset="75%" textAnchor="middle">{weight} KG</textPath></text>
      </g>
      <circle cx="300" cy="300" r="172" fill={u('b')} />
      <circle cx="300" cy="300" r="172" fill="none" stroke="#021f58" strokeOpacity="0.45" strokeWidth="4" />
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <circle key={a} cx="300" cy="162" r="9" fill="#04307f" stroke="#fff" strokeOpacity="0.25" transform={`rotate(${a} 300 300)`} />
      ))}
      <circle cx="300" cy="300" r="104" fill={u('s')} />
      <circle cx="300" cy="300" r="84" fill="none" stroke="#34416f" strokeOpacity="0.35" strokeWidth="2" />
      <circle cx="300" cy="300" r="44" fill="#050b2a" />
      <circle cx="300" cy="300" r="44" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="3" />
    </svg>
  );
});
