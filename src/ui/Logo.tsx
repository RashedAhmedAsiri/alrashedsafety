// OWNER: ui worker. The approved Alrasheed logo: «الراشد» above a navy book-top shield with Sahm's cat-eared face.
// Paths come from core/logoPaths.ts (exported from Figma), so it renders the same without any font loaded.
import { LOGO_CUT, LOGO_INK, LOCKUP_BOX, NAME_OFFSET, NAME_PATHS, SHIELD_BOX, SHIELD_PATHS } from '../core/logoPaths';

export interface LogoProps {
  /** Rendered height: px number or any CSS length (width follows the aspect ratio). */
  height?: number | string;
  /** Logo colour (the one ink colour); cut-outs stay white. */
  color?: string;
  /** Kept for callers; unused. */
  edge?: string;
  /** Kept for callers; unused. */
  light?: string;
  className?: string;
  title?: string;
  /** false: the shield only, without the name. */
  mark?: boolean;
}

export function Logo({ height = 96, color = LOGO_INK, className, title = 'الراشد', mark = true }: LogoProps) {
  const box = mark ? LOCKUP_BOX : SHIELD_BOX;
  const pad = 4;
  const vb = { x: box.x - pad, y: box.y - pad, w: box.w + pad * 2, h: box.h + pad * 2 };
  return (
    <svg
      className={className}
      viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
      role="img"
      aria-label={title}
      style={{ display: 'block', height, width: 'auto', maxWidth: '92vw', aspectRatio: `${vb.w} / ${vb.h}` }}
    >
      {mark && (
        <g transform={`translate(${NAME_OFFSET.x} ${NAME_OFFSET.y})`} fill={color}>
          {NAME_PATHS.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
      )}
      {SHIELD_PATHS.map(([d, k], i) => (
        <path key={i} d={d} fill={k === 'ink' ? color : LOGO_CUT} />
      ))}
    </svg>
  );
}
