/** Decorative wave and spheres (pure SVG, theme aware). */
export function Art({ className }: { className?: string }) {
  const stop = (v: string) => ({ stopColor: `rgb(var(--${v}))` });
  return (
    <svg viewBox="0 0 400 300" fill="none" aria-hidden className={className} preserveAspectRatio="xMaxYMin meet">
      <defs>
        <linearGradient id="art-wave" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style={stop("blue-hi")} /><stop offset="1" style={stop("blue-lo")} /></linearGradient>
        <radialGradient id="art-sphere" cx=".35" cy=".3" r=".8"><stop offset="0" style={stop("sphere-a")} /><stop offset="1" style={stop("sphere-b")} /></radialGradient>
        <radialGradient id="art-coral" cx=".35" cy=".3" r=".8"><stop offset="0" style={stop("coral-hi")} /><stop offset="1" style={stop("coral-lo")} /></radialGradient>
      </defs>
      <path d="M400 0V230C355 250 318 205 280 172C242 139 196 150 172 110C148 70 176 28 228 0Z" fill="url(#art-wave)" />
      <path d="M400 300V170C372 190 346 214 326 244C312 266 296 286 290 300Z" fill="rgb(var(--blue) / 0.3)" />
      <circle cx="300" cy="196" r="38" fill="url(#art-sphere)" />
      <circle cx="206" cy="232" r="15" fill="url(#art-coral)" />
    </svg>
  );
}
