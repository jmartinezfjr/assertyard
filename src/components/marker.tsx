import { BRAND } from "@/lib/brand";

/**
 * The logo: the target glued to cars in crash tests, with the four ticks used to line it up.
 * It carries its own background, so it works on any colour.
 */
export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <rect width="100" height="100" rx="22" fill={BRAND.yellow} />
      <LogoLines />
    </svg>
  );
}

export const LogoLines = () => (
  <g fill={BRAND.graphite} stroke={BRAND.graphite} strokeWidth="7">
    <circle cx="50" cy="50" r="27" fill="none" />
    <path stroke="none" d="M50 50V23A27 27 0 0 0 23 50Z M50 50V77A27 27 0 0 0 77 50Z" />
    <path fill="none" d="M50 9V24 M50 76V91 M9 50H24 M76 50H91" />
  </g>
);

const RULER = Array.from({ length: 72 }, (_, index) => index * 5);

/** The large target on the home page, drawn like an instrument. */
export function Target() {
  return (
    <svg className="target" viewBox="0 0 400 400" aria-hidden="true">
      <g className="target-ruler">
        {RULER.map((angle) => (
          <path key={angle} d={angle % 30 ? "M200 14V24" : "M200 14V34"} transform={`rotate(${angle} 200 200)`} />
        ))}
        <circle cx="200" cy="200" r="150" />
        <path d="M200 0V400 M0 200H400" />
      </g>
      <circle cx="200" cy="200" r="118" className="target-face" />
      <path d="M200 200V82A118 118 0 0 0 82 200Z M200 200V318A118 118 0 0 0 318 200Z" className="target-dark" />
      <circle cx="200" cy="200" r="118" className="target-ring" />
    </svg>
  );
}
