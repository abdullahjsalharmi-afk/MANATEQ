// The company's logo is shown as supplied (never redrawn or recoloured), on a light plate where the surface is
// dark or maroon, and the app falls back to its own mark when the data pack carries no artwork.
import { readFileSync } from 'node:fs';
import { createElement as el, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { brand, type Brand } from '@/data/brand';
import { Logo } from '@/design/core';

const markup = (node: ReactElement): string => renderToStaticMarkup(node);
const art: Brand = {
  logo: { src: 'data:image/svg+xml;base64,TE9HTw==', width: 80, height: 100 },
  symbol: { src: 'data:image/svg+xml;base64,U1lN', width: 50, height: 50 },
};
const none: Brand = { logo: null, symbol: null };

describe('Logo', () => {
  it('shows the whole logo as an image of the artwork, at its own proportions', () => {
    const html = markup(el(Logo, { brand: art, height: 100, label: 'Manateq' }));
    expect(html).toContain('<img');
    expect(html).toContain('src="data:image/svg+xml;base64,TE9HTw=="');
    expect(html).toContain('width="80"');
    expect(html).toContain('height="100"');
    expect(html).toContain('alt="Manateq"');
    expect(html).toContain('data-logo="full"');
    // Nothing is drawn by the app itself: no inline vector, no second image.
    expect(html).not.toContain('<svg');
    expect(html.match(/<img/g)).toHaveLength(1);
  });

  it('keeps clear space around the artwork, in proportion to its height', () => {
    expect(markup(el(Logo, { brand: art, height: 100 }))).toMatch(/padding:14px/);
    expect(markup(el(Logo, { brand: art, height: 50 }))).toMatch(/padding:7px/);
    expect(markup(el(Logo, { brand: art, kind: 'symbol', height: 20 }))).toMatch(/padding:4px/);
  });

  it('is decorative without a name, and named with one', () => {
    const quiet = markup(el(Logo, { brand: art }));
    expect(quiet).toContain('alt=""');
    expect(quiet).toContain('aria-hidden="true"');
    const named = markup(el(Logo, { brand: art, label: 'مناطق' }));
    expect(named).toContain('alt="مناطق"');
    expect(named).not.toContain('aria-hidden');
  });

  it('uses the emblem alone where asked, never the whole logo squeezed small', () => {
    const html = markup(el(Logo, { brand: art, kind: 'symbol', height: 18 }));
    expect(html).toContain('src="data:image/svg+xml;base64,U1lN"');
    expect(html).toContain('width="18"');
    expect(html).toContain('data-logo="symbol"');
    // With the whole logo only, a small place gets the prototype's mark, not an unreadable logo.
    const only: Brand = { logo: art.logo, symbol: null };
    const fallback = markup(el(Logo, { brand: only, kind: 'symbol', height: 18 }));
    expect(fallback).toContain('<svg');
    expect(fallback).not.toContain('<img');
  });

  it('falls back to the prototype’s own mark when the data pack carries no artwork', () => {
    const html = markup(el(Logo, { brand: none, height: 80, label: 'Manateq One' }));
    expect(html).toContain('<svg');
    expect(html).toContain('aria-label="Manateq One"');
    expect(html).not.toContain('<img');
  });
});

describe('the logo’s surface', () => {
  const tokens = readFileSync('src/design/tokens.css', 'utf8');
  const block = (selector: string): string => {
    const start = tokens.indexOf(selector);
    expect(start, selector).toBeGreaterThan(-1);
    return tokens.slice(start, tokens.indexOf('}', start));
  };

  it('is left alone on a light surface and becomes a white plate on a dark or maroon one', () => {
    expect(block(':root {')).toMatch(/--logo-plate:\s*transparent/);
    expect(block(":root[data-theme='dark'],\n[data-tone='dark'] {")).toMatch(/--logo-plate:\s*#ffffff/);
    expect(block("[data-tone='brand'] {\n  color-scheme")).toMatch(/--logo-plate:\s*#ffffff/);
  });

  it('never tints, filters, fades or blends the artwork', () => {
    const css = readFileSync('src/design/Logo/Logo.module.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css).not.toMatch(/filter|mix-blend|opacity|mask|invert/);
  });
});

describe('the artwork in the data pack', () => {
  it('is either absent or a self-contained image with real proportions', () => {
    for (const piece of [brand.logo, brand.symbol]) {
      if (piece === null) continue;
      expect(piece.src).toMatch(/^data:image\/(svg\+xml|png);base64,/);
      expect(piece.width).toBeGreaterThan(0);
      expect(piece.height).toBeGreaterThan(0);
    }
  });
});
