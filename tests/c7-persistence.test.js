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

describe('c7: a booked appointment is still there after a refresh', () => {
  async function book(site) {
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
  }

  it('keeps the confirmation and the appointment after a reload', async () => {
    const first = await renderSite();
    await book(first);
    expect(pageText(first.document)).toMatch(/\d{1,2}[:.]\d{2}/);

    // A reload keeps the browser storage but draws the page from scratch.
    const reloaded = await renderSite({ storage: first.window });
    const body = pageText(reloaded.document);
    expect(body).toMatch(/appointment confirmed|confirmation/i);
    expect(buttonByText(reloaded.document, /cancel/i)).not.toBeNull();
    expect(buttonByText(reloaded.document, /book another/i)).not.toBeNull();
    expect(body).toMatch(/Anna|Marc|hairdresser|stylist/i);
    expect(body).toMatch(/\d{1,2}[:.]\d{2}/);
    expect(body).toMatch(/Rita|appointment|confirmation/i);
  });
});
