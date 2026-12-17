// Shared helpers for the salon booking tests.
//
// The tests exercise the built site the way a client uses it: they load the
// page written by "npm run build" into a browser-like environment, click
// through the screens and look at what a person would see. Nothing here
// reaches into the app's source.

import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';

export const distDir = join(process.cwd(), 'dist');
const BASE_URL = 'http://localhost/test/';

/** Reads a file from the built site, or null when it is absent. */
async function readDist(relPath) {
  const clean = relPath.replace(/^\.?\//, '');
  const filePath = join(distDir, clean);
  if (!existsSync(filePath)) return null;
  return readFile(filePath, 'utf-8');
}

/** Turns a script src on the page into a path inside dist. */
function resolveSrc(src) {
  // Absolute addresses are resolved against the folder the site is served
  // from, the way the test site serves it under /test/.
  const withoutBase = src.replace(/^https?:\/\/[^/]+/, '');
  return withoutBase.replace(/^\/?test\//, '').replace(/^\//, '');
}

/**
 * Removes the pieces of an ES module that a plain script cannot run, so the
 * bundled page can be executed in the test environment. Everything else is
 * left untouched.
 */
function makeRunnable(code) {
  return code
    .replace(/import\.meta\.url/g, JSON.stringify(BASE_URL))
    .replace(/^\s*import\s+[^;]+;?\s*$/gm, '')
    .replace(/^\s*export\s+default\s+/gm, '')
    .replace(/^\s*export\s+\{[^}]*\};?\s*$/gm, '')
    .replace(/^\s*export\s+(const|let|var|function|class)\s+/gm, '$1 ');
}

/** Copies the saved browser storage from one window to another. */
function copyStorage(from, to) {
  if (!from || !to) return;
  try {
    for (let i = 0; i < from.localStorage.length; i++) {
      const key = from.localStorage.key(i);
      to.localStorage.setItem(key, from.localStorage.getItem(key));
    }
  } catch {
    // storage may be unavailable; the test then simply sees no saved data
  }
}

/**
 * Loads the built page, runs its scripts and returns the document the way a
 * client would see it. Pass a previous window to act like a page refresh:
 * the saved browser storage is carried over.
 */
export async function renderSite({ path = 'index.html', storage, baseURL = BASE_URL } = {}) {
  const html = await readDist(path);
  if (html === null) {
    throw new Error(
      'The built site is missing: run "npm run build" before the tests.'
    );
  }

  const dom = new JSDOM(html, {
    url: baseURL,
    runScripts: 'outside-only',
    pretendToBeVisual: true
  });
  const { window } = dom;
  const document = window.document;

  if (storage) copyStorage(storage, window);

  // Seed a fixed "now" so the coming two weeks are the same on every run.
  const fixedNow = new Date();
  fixedNow.setHours(9, 0, 0, 0);
  window.Date = class extends Date {
    constructor(...args) {
      if (args.length === 0) super(fixedNow.getTime());
      else super(...args);
    }
    static now() {
      return fixedNow.getTime();
    }
  };

  const errors = [];
  const scripts = Array.from(document.querySelectorAll('script'));
  for (const script of scripts) {
    if (script.type && script.type !== 'module' && script.type !== 'text/javascript') {
      continue;
    }
    let code;
    if (script.src) {
      code = await readDist(resolveSrc(script.getAttribute('src')));
    } else {
      code = script.textContent;
    }
    if (!code) continue;
    try {
      window.eval(makeRunnable(code));
    } catch (err) {
      errors.push(err);
    }
  }

  // Let anything drawn after the first tick settle.
  await new Promise((resolve) => setTimeout(resolve, 50));

  return { dom, window, document, errors };
}

/** Returns all text visible on the page. */
export function pageText(document) {
  return document.body ? document.body.textContent || '' : '';
}

/** All elements that look like a service card. */
export function serviceCards(document) {
  return Array.from(
    document.querySelectorAll('[data-service], .service, [role="listitem"], li')
  ).filter((el) => (el.textContent || '').trim().length > 0);
}

/** All elements that look like a hairdresser option. */
export function hairdresserOptions(document) {
  return Array.from(
    document.querySelectorAll('[data-hairdresser], .hairdresser, [role="option"]')
  ).filter((el) => (el.textContent || '').trim().length > 0);
}

/** All elements that look like a day in the two-week list. */
export function dayOptions(document) {
  return Array.from(
    document.querySelectorAll('[data-day], .day, .calendar-day')
  ).filter((el) => (el.textContent || '').trim().length > 0);
}

/** All buttons that show a start time such as "09:30". */
export function timeButtons(document) {
  return Array.from(document.querySelectorAll('button, [role="button"]')).filter((el) =>
    /\d{1,2}[:.]\d{2}/.test(el.textContent || '')
  );
}

/** Clicks an element and lets the page settle. */
export async function click(el) {
  el.click();
  await new Promise((resolve) => setTimeout(resolve, 30));
}

/** Finds a button by its visible text, or null. */
export function buttonByText(document, pattern) {
  return (
    Array.from(document.querySelectorAll('button, [role="button"], a')).find((el) =>
      pattern.test((el.textContent || '').trim())
    ) || null
  );
}

/** Fills an input that matches a label or name, and fires the usual events. */
export function fillInput(document, pattern, value) {
  const input = Array.from(document.querySelectorAll('input, textarea')).find((el) => {
    const label = el.getAttribute('aria-label') || '';
    const name = el.getAttribute('name') || '';
    const id = el.getAttribute('id') || '';
    const placeholder = el.getAttribute('placeholder') || '';
    const nearby = el.id ? document.querySelector(`label[for="${el.id}"]`) : null;
    const labelText = nearby ? nearby.textContent || '' : '';
    return pattern.test(`${label} ${name} ${id} ${placeholder} ${labelText}`);
  });
  if (!input) return null;
  input.value = value;
  input.dispatchEvent(new input.ownerDocument.defaultView.Event('input', { bubbles: true }));
  input.dispatchEvent(new input.ownerDocument.defaultView.Event('change', { bubbles: true }));
  return input;
}

/** The saved booking data in the browser storage as one big string. */
export function storageDump(window) {
  try {
    let out = '';
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      out += key + '=' + window.localStorage.getItem(key) + '\n';
    }
    return out;
  } catch {
    return '';
  }
}

/** Starts a small static server for dist/ under the given folder path. */
export async function startSiteServer(prefix = '/test/') {
  const { createServer } = await import('node:http');
  const { extname } = await import('node:path');
  let base = prefix.startsWith('/') ? prefix : `/${prefix}`;
  if (!base.endsWith('/')) base += '/';

  const types = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.ico': 'image/x-icon'
  };

  const server = createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      if (!pathname.startsWith(base)) {
        res.statusCode = 404;
        res.end('Not found');
        return;
      }
      let rel = pathname.slice(base.length);
      if (rel === '' || rel.endsWith('/')) rel += 'index.html';
      const filePath = join(distDir, rel);
      const data = await readFile(filePath);
      res.statusCode = 200;
      res.setHeader('content-type', types[extname(filePath)] || 'application/octet-stream');
      res.end(data);
    } catch {
      res.statusCode = 404;
      res.end('Not found');
    }
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return {
    url: `http://127.0.0.1:${port}${base}`,
    close: () => new Promise((resolve) => server.close(resolve))
  };
}

function matches(pattern, text) {
  if (pattern instanceof RegExp) return pattern.test(text);
  return String(text).toLowerCase().includes(String(pattern).toLowerCase());
}

function wrapElement(window, element) {
  return {
    element,
    count: () => (element ? 1 : 0),
    async click() {
      if (!element || element.disabled) return;
      element.click();
      await new Promise((resolve) => setTimeout(resolve, 30));
    },
    async fill(value) {
      if (!element) return;
      element.value = value;
      element.dispatchEvent(new window.Event('input', { bubbles: true }));
      element.dispatchEvent(new window.Event('change', { bubbles: true }));
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  };
}

function createLocator(window, query) {
  return {
    first: () => wrapElement(window, query()[0]),
    count: () => query().length,
    filter: ({ hasText }) =>
      createLocator(window, () => query().filter((el) => matches(hasText, el.textContent || ''))),
    async click() {
      const first = query()[0];
      await wrapElement(window, first).click();
    }
  };
}

function findLabel(document, pattern) {
  return Array.from(document.querySelectorAll('input, textarea, select')).filter((el) => {
    const label = el.id ? document.querySelector(`label[for="${el.id}"]`) : null;
    const wrapping = el.closest ? el.closest('label') : null;
    const text = [
      el.getAttribute('aria-label') || '',
      el.getAttribute('name') || '',
      el.getAttribute('id') || '',
      el.getAttribute('placeholder') || '',
      label ? label.textContent || '' : '',
      wrapping ? wrapping.textContent || '' : ''
    ].join(' ');
    return matches(pattern, text);
  });
}

function findRole(document, role, options = {}) {
  const selector =
    role === 'button' ? 'button, [role="button"]' : role === 'link' ? 'a, [role="link"]' : `[role="${role}"]`;
  return Array.from(document.querySelectorAll(selector)).filter((el) => {
    if (options.name === undefined) return true;
    const name = `${el.getAttribute('aria-label') || ''} ${el.textContent || ''}`.trim();
    return matches(options.name, name);
  });
}

function createPage(window, document) {
  return {
    title: () => document.title,
    textContent: async (selector) => {
      const el = document.querySelector(selector);
      return el ? el.textContent : null;
    },
    evaluate: async (fn) => window.eval(`(${fn.toString()})()`),
    locator: (selector) => createLocator(window, () => Array.from(document.querySelectorAll(selector))),
    getByRole: (role, options) => createLocator(window, () => findRole(document, role, options)),
    getByLabel: (pattern) => createLocator(window, () => findLabel(document, pattern))
  };
}

/** Opens the built site in a browser-like environment served by server. */
export async function openSite(server) {
  const response = await fetch(server.url);
  if (!response.ok) throw new Error(`Could not load ${server.url}: ${response.status}`);
  const html = await response.text();

  const dom = new JSDOM(html, {
    url: server.url,
    runScripts: 'outside-only',
    pretendToBeVisual: true
  });
  const { window } = dom;
  const document = window.document;

  const fixedNow = new Date();
  fixedNow.setHours(9, 0, 0, 0);
  window.Date = class extends Date {
    constructor(...args) {
      if (args.length === 0) super(fixedNow.getTime());
      else super(...args);
    }
    static now() {
      return fixedNow.getTime();
    }
  };

  for (const script of Array.from(document.querySelectorAll('script'))) {
    if (script.type && script.type !== 'module' && script.type !== 'text/javascript') continue;
    let code;
    if (script.src) {
      const res = await fetch(new URL(script.getAttribute('src'), server.url).toString());
      if (!res.ok) throw new Error(`Could not load script ${script.src}: ${res.status}`);
      code = await res.text();
    } else {
      code = script.textContent;
    }
    if (!code) continue;
    window.eval(makeRunnable(code));
  }

  await new Promise((resolve) => setTimeout(resolve, 50));

  const page = createPage(window, document);
  const close = async () => dom.window.close();
  return { page, browser: { close }, close };
}

export async function chooseFirstService(page) {
  const service = page.locator('[data-service], .service').first();
  await service.click();
  const next = page.getByRole('button', { name: /next|continue/i }).first();
  if (await next.count()) await next.click();
}

export async function chooseFirstHairdresser(page) {
  const hairdresser = page.locator('[data-hairdresser], .hairdresser, [role="option"]').first();
  await hairdresser.click();
  const next = page.getByRole('button', { name: /next|continue|choose time|see times/i }).first();
  if (await next.count()) await next.click();
}

export async function chooseFirstOpenDay(page) {
  const day = page.locator('[data-day]:not([disabled]), .day.open').first();
  await day.click();
}

export async function chooseFirstTime(page) {
  const time = page
    .locator('button, [role="button"]')
    .filter({ hasText: /\d{1,2}[:.]\d{2}/ })
    .first();
  await time.click();
}
