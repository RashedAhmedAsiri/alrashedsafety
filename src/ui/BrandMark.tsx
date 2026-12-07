// OWNER: ui worker. The Alrasheed app icon as an inline SVG (same drawing as public/icons/icon.svg):
// the book-top shield with Sahm's face, on a white rounded tile.
import { LOGO_CUT, LOGO_INK, SHIELD_BOX, SHIELD_PATHS } from '../core/logoPaths';

export interface BrandMarkProps {
  size?: number | string;
  /** Draw the white tile behind the shield (default true). */
  tile?: boolean;
  className?: string;
  title?: string;
}

export function BrandMark({ size = 64, tile = true, className, title }: BrandMarkProps) {
  const h = tile ? 372 : 500;
  const s = h / SHIELD_BOX.h;
  const tx = 256 - (SHIELD_BOX.x + SHIELD_BOX.w / 2) * s;
  const ty = 256 - (SHIELD_BOX.y + SHIELD_BOX.h / 2) * s;
  return (
    <svg
      className={className}
      viewBox="0 0 512 512"
      width={size}
      height={size}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {tile && <rect width={512} height={512} rx={112} fill={LOGO_CUT} />}
      <g transform={`translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${s.toFixed(4)})`}>
        {SHIELD_PATHS.map(([d, k], i) => (
          <path key={i} d={d} fill={k === 'ink' ? LOGO_INK : LOGO_CUT} />
        ))}
      </g>
    </svg>
  );
}
