import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { startSiteServer, openSite, chooseFirstService, chooseFirstHairdresser } from './helpers.js';

describe('c10: the same page works under a folder path', () => {
  let server;
  let browser;

  beforeAll(async () => {
    // Serve the site under /test/ the way the test site does, not at the root.
    server = await startSiteServer('/test/');
    browser = await openSite(server);
  });

  afterAll(async () => {
    await browser.close();
    await server.close();
  });

  it('loads the root page under /test/ without broken addresses', async () => {
    const title = await browser.page.title();
    const body = await browser.page.textContent('body');
    expect(body.trim().length).toBeGreaterThan(0);

    // Every link and asset inside the page must use a relative address, or
    // it would break when the site is served under a folder path.
    const hasAbsolute = await browser.page.evaluate(() => {
      const nodes = document.querySelectorAll('link[href], script[src], img[src], a[href]');
      for (const n of nodes) {
        const attr = n.getAttribute('href') || n.getAttribute('src') || '';
        if (attr.startsWith('/')) return attr;
      }
      return null;
    });
    expect(hasAbsolute).toBeNull();
  });

  it('the client can choose a service and a hairdresser under /test/', async () => {
    await chooseFirstService(browser.page);
    await chooseFirstHairdresser(browser.page);

    const days = browser.page.locator('[data-day], .day, .calendar-day');
    expect(await days.count()).toBeGreaterThan(0);
  });
});
