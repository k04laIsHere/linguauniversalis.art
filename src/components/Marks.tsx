/** Continuous contours for the journey. The two forms share one outline. */
export function Seed({ size = 46 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 64 64" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M35 4C21 7 27 20 13 27C-1 34 7 59 25 54C34 52 39 65 51 53C68 35 50 31 51 20C53 10 45 1 35 4Z"/>
      <path d="M39 9C26 10 38 27 21 32C8 35 13 53 24 47C37 40 40 59 49 47C60 33 37 33 45 19C49 13 44 8 39 9Z"/>
      <path d="M38 22C39 36 22 33 23 39C25 43 33 35 40 43C46 51 49 40 44 38C39 35 36 31 38 22Z" fill="currentColor" stroke="none"/>
      <circle cx="39" cy="16" r="2.7" fill="currentColor" stroke="none"/>
    </svg>
  );
}

// The broken radii and the central disc echo the carved circles in Orsini's work.
const spokes = Array.from({ length: 48 }, (_, i) => (
  <path key={i} d={`M32 ${i % 2 ? 9 : 3}V${i % 3 ? 19 : 21}`} transform={`rotate(${i * 7.5} 32 32)`} />
));

export function Seal({ size = 42 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.45">
      {spokes}
      <circle cx="32" cy="32" r="10" />
      <circle cx="32" cy="32" r="5.4" fill="currentColor" stroke="none" />
    </svg>
  );
}

const icons = {
  play: 'M6 3 21 12 6 21Z',
  pause: 'M5 4H10V20H5ZM14 4H19V20H14Z',
  arrow: 'M3 12h18m-7-7 7 7-7 7',
  diagonal: 'M5 19 19 5M5 5h14v14',
  expand: 'M3.5 9V3.5H9m6 0h5.5V9M3.5 15v5.5H9m6 0h5.5V15',
  close: 'M5 5l14 14M19 5 5 19',
  menu: 'M2 8h20M2 16h20',
  down: 'M5 9l7 7 7-7',
  grid: 'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
  portal: 'M2 21v-9.5a10 10 0 0 1 20 0V21M6 21v-9a6 6 0 0 1 12 0v9M10 21v-8.5a2 2 0 0 1 4 0V21',
  plus: 'M3 12h18M12 3v18',
  minus: 'M3 12h18',
};

export function Icon({ name, size = 20, angle = 0 }: { name: keyof typeof icons; size?: number; angle?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5" fill="none">
      <path d={icons[name]} transform={`rotate(${angle} 12 12)`} />
    </svg>
  );
}
