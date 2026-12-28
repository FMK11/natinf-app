/** Balance de justice posée sur une base de données. Mêmes tracés que les icônes de `public/`. */
export const Logo = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
    <rect width="64" height="64" rx="14" fill="#0c1017" />
    <g fill="none" stroke="#ffb22e" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M32 9v24M14 15h36M14 15 8.5 27M14 15l5.5 12M50 15l-5.5 12M50 15l5.5 12" />
      <path d="M7.5 27h13a6.5 6.5 0 0 1-13 0zM43.5 27h13a6.5 6.5 0 0 1-13 0z" fill="#ffb22e" />
      <ellipse cx="32" cy="38" rx="11.5" ry="4.5" />
      <path d="M20.5 38v15c0 2.5 5.1 4.5 11.5 4.5s11.5-2 11.5-4.5V38M20.5 45.5c0 2.5 5.1 4.5 11.5 4.5s11.5-2 11.5-4.5" />
    </g>
  </svg>
);
