/* What this device should be sent. */
export const matches = (q) => window.matchMedia(q).matches;
export const PHONE = '(max-width: 900px) and (orientation: portrait)';

/** Weak chip, little memory or a slow connection. */
export const isWeak = () => (navigator.hardwareConcurrency ?? 8) <= 4 || (navigator.deviceMemory ?? 8) <= 3 || Boolean(navigator.connection?.effectiveType?.endsWith('2g')) || (navigator.connection?.downlink ?? 10) < 1;
export const wantsStill = () => matches('(prefers-reduced-motion: reduce)') || Boolean(navigator.connection?.saveData);
