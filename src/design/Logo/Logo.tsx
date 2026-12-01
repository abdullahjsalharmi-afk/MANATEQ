import { brand as companyBrand, type Brand } from '@/data/brand';
import { cx } from '../cx';
import { Mark } from '../Mark/Mark';
import styles from './Logo.module.css';

export interface LogoProps {
  /** `full` is the whole logo (emblem, wordmarks, descriptor); `symbol` is the emblem alone, for small places. */
  kind?: 'full' | 'symbol';
  /** Height of the artwork in pixels. The clear space around it is added to that. Default 72. */
  height?: number;
  /** Accessible name (the company's name). Without it the logo is decorative. */
  label?: string;
  className?: string;
  /** The artwork to draw. Defaults to the company's; tests and the gallery pass their own. */
  brand?: Brand;
}

/** The clear space kept around the artwork, as a share of its height. */
const CLEAR = { full: 0.14, symbol: 0.2 } as const;

/**
 * Manateq's logo, shown exactly as supplied: never redrawn, recoloured, stretched or cropped. Its colours are
 * made for a light surface, so on a dark or maroon one it sits on a light plate (the `--logo-plate` token);
 * on a light surface the plate is not painted and only the clear space remains. Below about 56 px of height
 * the wordmarks cannot be read: use `symbol` there.
 *
 * The artwork comes with the data pack and is not part of the published source. Without it this draws the
 * prototype's own mark, so the app still builds and reads the same.
 */
export function Logo({ kind = 'full', height = 72, label, className, brand = companyBrand }: LogoProps) {
  const art = kind === 'symbol' ? (brand.symbol ?? null) : brand.logo;
  if (!art) return <Mark size={kind === 'symbol' ? height : Math.round(height * 0.6)} {...(label ? { label } : {})} {...(className ? { className } : {})} />;
  const width = Math.round((height * art.width) / art.height);
  const pad = Math.round(height * CLEAR[kind]);
  const outer = Math.min(width, height) + pad * 2;
  const radius = kind === 'symbol' ? Math.round(outer * 0.225) : Math.min(18, Math.round(outer * 0.16));
  return (
    <span className={cx(styles.plate, className)} style={{ padding: pad, borderRadius: radius }} data-logo={kind}>
      <img className={styles.art} src={art.src} width={width} height={height} alt={label ?? ''} draggable={false} {...(label ? {} : { 'aria-hidden': true })} />
    </span>
  );
}
