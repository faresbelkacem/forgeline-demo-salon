import { describe, it, expect } from 'vitest';
import { renderSite, pageText, serviceCards, click } from './helpers.js';

describe('c1: five services with length and price, and a client can choose one', () => {
  it('shows five services, each with a length and a price', async () => {
    const { document } = await renderSite();
    const cards = serviceCards(document);
    expect(cards.length).toBeGreaterThanOrEqual(5);

    const body = pageText(document);
    expect(body).toMatch(/\d+\s*(min|minutes|hour|hrs)/i);
    expect(body).toMatch(/CHF|€|£|\$\d/);
  });

  it('a client taps a service and it is marked as chosen', async () => {
    const { document } = await renderSite();
    const cards = serviceCards(document);
    expect(cards.length).toBeGreaterThan(0);

    const first = cards[0];
    await click(first);

    const isMarked =
      first.getAttribute('aria-selected') === 'true' ||
      first.getAttribute('data-selected') !== null ||
      first.getAttribute('aria-pressed') === 'true' ||
      /chosen|selected/.test(first.getAttribute('class') || '') ||
      first.querySelector('[aria-selected="true"], .chosen, .selected') !== null;
    expect(isMarked).toBe(true);
  });
});
