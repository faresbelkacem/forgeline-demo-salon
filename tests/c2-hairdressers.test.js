import { describe, it, expect } from 'vitest';
import { renderSite, pageText, serviceCards, hairdresserOptions, click, buttonByText } from './helpers.js';

describe('c2: three hairdressers and an any choice after choosing a service', () => {
  async function goToHairdressers() {
    const site = await renderSite();
    const cards = serviceCards(site.document);
    await click(cards[0]);
    const next = buttonByText(site.document, /next|continue|choose hairdresser|stylist/i);
    if (next) await click(next);
    return site;
  }

  it('shows three hairdressers after choosing a service', async () => {
    const { document } = await goToHairdressers();
    expect(hairdresserOptions(document).length).toBeGreaterThanOrEqual(3);
  });

  it('offers a choice for any hairdresser', async () => {
    const { document } = await goToHairdressers();
    expect(pageText(document)).toMatch(/any hairdresser|any stylist|no preference/i);
  });

  it('a client can choose one hairdresser', async () => {
    const { document } = await goToHairdressers();
    const options = hairdresserOptions(document);
    expect(options.length).toBeGreaterThan(0);
    const first = options[0];
    await click(first);
    const isMarked =
      first.getAttribute('aria-pressed') === 'true' ||
      first.getAttribute('aria-selected') === 'true' ||
      /chosen|selected/.test(first.getAttribute('class') || '');
    expect(isMarked).toBe(true);
  });
});
