import { describe, it, expect } from 'vitest';
import { renderSite, serviceCards, hairdresserOptions, dayOptions, timeButtons, click, buttonByText } from './helpers.js';

describe('c4: a long service such as highlights offers no start time ending after 18:00', () => {
  async function goToTimesForHighlights() {
    const site = await renderSite();
    const cards = serviceCards(site.document);
    const highlights = cards.find((el) => /highlight|mèches|strähnen|balayage/i.test(el.textContent || ''));
    await click(highlights || cards[0]);
    const next = buttonByText(site.document, /next|continue/i);
    if (next) await click(next);
    await click(hairdresserOptions(site.document)[0]);
    const next2 = buttonByText(site.document, /next|continue|choose time|see times/i);
    if (next2) await click(next2);
    const openDay = dayOptions(site.document).find(
      (el) => !/closed|disabled/i.test((el.getAttribute('class') || '') + el.getAttribute('aria-disabled'))
    );
    await click(openDay || dayOptions(site.document)[0]);
    return site;
  }

  it('shows no start time that would run past closing time', async () => {
    const { document } = await goToTimesForHighlights();
    const times = timeButtons(document);
    expect(times.length).toBeGreaterThan(0);

    // Highlights take long enough that a start at 18:00 could never finish
    // by closing time, so it must not be offered.
    const lateStarts = times.filter((el) => /18[:.]\s*00|18$/.test((el.textContent || '').trim()));
    expect(lateStarts.length).toBe(0);
  });
});
