import { describe, it, expect } from 'vitest';
import { renderSite, pageText, serviceCards, hairdresserOptions, dayOptions, click, buttonByText } from './helpers.js';

describe('c3: the next fourteen days, with Sunday and Monday closed', () => {
  async function goToDays() {
    const site = await renderSite();
    await click(serviceCards(site.document)[0]);
    const next = buttonByText(site.document, /next|continue/i);
    if (next) await click(next);
    await click(hairdresserOptions(site.document)[0]);
    const next2 = buttonByText(site.document, /next|continue|choose time|see times/i);
    if (next2) await click(next2);
    return site;
  }

  it('lists the coming fourteen days', async () => {
    const { document } = await goToDays();
    expect(dayOptions(document).length).toBeGreaterThanOrEqual(14);
  });

  it('shows Sunday and Monday as closed', async () => {
    const { document } = await goToDays();
    const text = pageText(document);
    expect(text).toMatch(/sunday|sun/i);
    expect(text).toMatch(/monday|mon/i);
    expect(text).toMatch(/closed/i);
  });

  it('does not let a client choose a closed day', async () => {
    const { document } = await goToDays();
    const closedDays = dayOptions(document).filter((el) => {
      const text = (el.textContent || '') + ' ' + (el.getAttribute('class') || '');
      return /sun|mon|closed/i.test(text);
    });
    expect(closedDays.length).toBeGreaterThan(0);
    for (const day of closedDays) {
      const blocked =
        day.disabled === true ||
        day.getAttribute('aria-disabled') === 'true' ||
        /closed|disabled/.test(day.getAttribute('class') || '');
      expect(blocked).toBe(true);
    }
  });
});
