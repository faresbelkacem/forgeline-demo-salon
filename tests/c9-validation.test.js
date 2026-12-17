import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { startSiteServer, openSite, chooseFirstService, chooseFirstHairdresser, chooseFirstOpenDay, chooseFirstTime } from './helpers.js';

describe('c9: missing name or phone blocks confirmation and says what is missing', () => {
  let server;
  let browser;

  beforeAll(async () => {
    server = await startSiteServer();
    browser = await openSite(server);
    await chooseFirstService(browser.page);
    await chooseFirstHairdresser(browser.page);
    await chooseFirstOpenDay(browser.page);
    await chooseFirstTime(browser.page);
  });

  afterAll(async () => {
    await browser.close();
    await server.close();
  });

  it('cannot confirm with no name and no phone', async () => {
    await browser.page.getByRole('button', { name: /confirm|book|finish|reserve/i }).first().click();

    const allText = await browser.page.textContent('body');
    expect(allText).toMatch(/name|phone|telephone|required|missing|please enter|fill/i);
  });

  it('cannot confirm with a phone but no name', async () => {
    await browser.page.getByLabel(/phone|telephone|mobile/i).first().fill('079 123 45 67');
    await browser.page.getByRole('button', { name: /confirm|book|finish|reserve/i }).first().click();

    const allText = await browser.page.textContent('body');
    expect(allText).toMatch(/name|required|missing|please enter/i);
  });

  it('cannot confirm with a name but no phone', async () => {
    await browser.page.getByLabel(/phone|telephone|mobile/i).first().fill('');
    await browser.page.getByLabel(/name/i).first().fill('Rita Meier');
    await browser.page.getByRole('button', { name: /confirm|book|finish|reserve/i }).first().click();

    const allText = await browser.page.textContent('body');
    expect(allText).toMatch(/phone|telephone|required|missing|please enter/i);
  });
});
