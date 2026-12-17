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

// c8: a client cancels an appointment and that start time is offered again.

async function pickFirstOpenDay(site) {
  const openDay = dayOptions(site.document).find(
    (el) => !/closed|disabled/i.test((el.getAttribute('class') || '') + el.getAttribute('aria-disabled'))
  );
  await click(openDay || dayOptions(site.document)[0]);
}

async function goToTimesForFirstHairdresser(site) {
  const { document } = site;
  await click(serviceCards(document)[0]);
  const next1 = buttonByText(document, /next|continue/i);
  if (next1) await click(next1);
  await click(hairdresserOptions(document)[0]);
  const next2 = buttonByText(document, /next|continue|choose time|see times/i);
  if (next2) await click(next2);
  await pickFirstOpenDay(site);
}

describe('c8: canceling an appointment makes the time free again', () => {
  it('offers the cancelled start time again after canceling', async () => {
    const site = await renderSite();
    const { document } = site;

    await goToTimesForFirstHairdresser(site);
    const times = timeButtons(document);
    expect(times.length).toBeGreaterThan(0);
    const bookedTime = (times[0].textContent || '').trim();
    await click(times[0]);

    fillInput(document, /name/i, 'Rita Meier');
    fillInput(document, /phone|telephone|mobile/i, '079 123 45 67');
    const confirmBtn = buttonByText(document, /confirm|book|reserve|finish/i);
    if (confirmBtn) await click(confirmBtn);

    // The booked start time is taken now.
    const cancelBtn = buttonByText(document, /cancel|annuler|abbrechen|remove/i);
    expect(cancelBtn).not.toBeNull();
    await click(cancelBtn);

    // After cancelling, the same start time must be offered again.
    const again = await renderSite({ storage: site.window });
    await goToTimesForFirstHairdresser(again);
    const timesAfter = timeButtons(again.document).map((el) => (el.textContent || '').trim());
    expect(timesAfter).toContain(bookedTime);
  });
});
