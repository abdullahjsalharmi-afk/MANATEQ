import path from 'node:path';
import type { Page } from '@playwright/test';

const APP_FILE = path.resolve(process.env.MQ_APP_FILE ?? 'preview/index.html');

export interface OpenOptions {
  /** Hash route, e.g. '/services/A4'. Default '/'. */
  route?: string;
  /** Demo profile to start with. Default 'tenant'. */
  demo?: 'tenant' | 'prospect' | 'guest';
  lang?: 'ar' | 'en';
  theme?: 'light' | 'dark';
  /** Simulation speed multiplier (the app reads ?speed=). Tests use a fast clock. */
  speed?: number;
  /** Text size setting, 0 (small) to 3 (largest). Default: the app's own default. */
  text?: 0 | 1 | 2 | 3;
}

/** Opens the app in a known state. Each test starts from a fresh demo world. */
export async function openApp(page: Page, options: OpenOptions = {}): Promise<void> {
  const { route = '/', demo = 'tenant', lang = 'ar', theme = 'light', speed = 20, text } = options;
  const query = `?reset=1&demo=${demo}&lang=${lang}&theme=${theme}&speed=${speed}${text === undefined ? '' : `&text=${text}`}`;
  await page.goto(`file://${APP_FILE}${query}#${route}`);
  await page.evaluate(() => document.fonts.ready);
}

/** Collects page errors and console errors so a test can assert there were none. */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  return errors;
}

/**
 * A day counted from today, for tests that pick a date: nothing in the suite may depend on the day it runs.
 * With `workday`, a Friday or Saturday moves on to Sunday (the working week in Qatar is Sunday to Thursday).
 */
export function daysAhead(days: number, options: { workday?: boolean } = {}): { date: Date; iso: string; day: number; year: number } {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  if (options.workday) while (date.getDay() === 5 || date.getDay() === 6) date.setDate(date.getDate() + 1);
  const iso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  return { date, iso, day: date.getDate(), year: date.getFullYear() };
}

/** The gap between the parts of a printed date: the app keeps dates whole with no-break spaces and joiners. */
export const GAP = '[\\s\\u00a0\\u2060]+';
