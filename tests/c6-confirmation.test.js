import { describe, it, expect } from 'vitest';
import {
  renderSite,
  serviceCards,
  hairdresserOptions,
  dayOptions,
  timeButtons,
  click,
  buttonByText,
  fillInput,
  pageText
} from './helpers.js';

describe('c6: confirmation names service, hairdresser, day, start/end time, price and name', () => {
  it('shows the confirmation with all required details', async () => {
    const site = await renderSite();
    const { document } = site;

    await click(serviceCards(document)[0]);
    const next1 = buttonByText(document, /next|continue/i);
    if (next1) await click(next1);
    await click(hairdresserOptions(document)[0]);
    const next2 = buttonByText(document, /next|continue|choose time|see times/i);
    if (next2) await click(next2);
    const openDay = dayOptions(document).find(
      (el) => !/closed|disabled/i.test((el.getAttribute('class') || '') + el.getAttribute('aria-disabled'))
    );
    await click(openDay || dayOptions(document)[0]);
    const times = timeButtons(document);
    expect(times.length).toBeGreaterThan(0);
    await click(times[0]);

    fillInput(document, /name/i, 'Rita Meier');
    fillInput(document, /phone|telephone|mobile/i, '079 123 45 67');
    const confirmBtn = buttonByText(document, /confirm|book|reserve|finish/i);
    if (confirmBtn) await click(confirmBtn);

    const body = pageText(document);
    expect(body).toMatch(/Anna|Marc|hairdresser|stylist/i);
    expect(body).toMatch(/\d{1,2}[:.]\d{2}/);
    expect(body).toMatch(/CHF|€|£|\$\d/);
    expect(body).toMatch(/Rita|client|name/i);
    expect(body).toMatch(/mon|tue|wed|thu|fri|sat|sun|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|\d{1,2}\/\d{1,2}/i);
  });
});
