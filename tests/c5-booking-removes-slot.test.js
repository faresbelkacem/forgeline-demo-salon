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
  storageDump
} from './helpers.js';

// c5: booking a haircut with Anna makes that start time disappear for Anna,
//     while it is still offered for Marc.

async function pickFirstServiceAndHairdresser(site, hairdresserName) {
  const { document } = site;
  const bookAnother = buttonByText(document, /book another|new appointment/i);
  if (bookAnother) await click(bookAnother);
  await click(serviceCards(document).find((el) => /haircut|cut|trim/i.test(el.textContent || '')) || serviceCards(document)[0]);
  const next = buttonByText(document, /next|continue/i);
  if (next) await click(next);
  const options = hairdresserOptions(document);
  const chosen = options.find((el) => new RegExp(hairdresserName, 'i').test(el.textContent || '')) || options[0];
  await click(chosen);
  const next2 = buttonByText(document, /next|continue|choose time|see times/i);
  if (next2) await click(next2);
}

async function pickFirstOpenDayAndTime(site) {
  const { document } = site;
  const openDay = dayOptions(document).find(
    (el) => !/closed|disabled/i.test((el.getAttribute('class') || '') + el.getAttribute('aria-disabled'))
  );
  await click(openDay || dayOptions(document)[0]);
  const times = timeButtons(document);
  expect(times.length).toBeGreaterThan(0);
  const first = times[0];
  const timeText = (first.textContent || '').trim();
  await click(first);
  return timeText;
}

async function confirm(site, name = 'Rita Meier', phone = '079 123 45 67') {
  fillInput(site.document, /name/i, name);
  fillInput(site.document, /phone|telephone|mobile/i, phone);
  const button = buttonByText(site.document, /confirm|book|reserve|finish/i);
  if (button) await click(button);
}

describe('c5: a booked start time leaves Anna and stays for Marc', () => {
  it('removes the booked start time for Anna but keeps it for Marc', async () => {
    // Book with Anna.
    const anna = await renderSite();
    await pickFirstServiceAndHairdresser(anna, 'anna');
    const bookedTime = await pickFirstOpenDayAndTime(anna);
    await confirm(anna);
    expect(storageDump(anna.window)).not.toBe('');

    // After the booking, Anna no longer offers that start time.
    const annaAgain = await renderSite({ storage: anna.window });
    await pickFirstServiceAndHairdresser(annaAgain, 'anna');
    const annaOpenDay = dayOptions(annaAgain.document).find(
      (el) => !/closed|disabled/i.test((el.getAttribute('class') || '') + el.getAttribute('aria-disabled'))
    );
    await click(annaOpenDay || dayOptions(annaAgain.document)[0]);
    const annaTimes = timeButtons(annaAgain.document).map((el) => (el.textContent || '').trim());
    expect(annaTimes).not.toContain(bookedTime);

    // The same start time is still offered for Marc.
    const marc = await renderSite({ storage: anna.window });
    await pickFirstServiceAndHairdresser(marc, 'marc');
    const marcOpenDay = dayOptions(marc.document).find(
      (el) => !/closed|disabled/i.test((el.getAttribute('class') || '') + el.getAttribute('aria-disabled'))
    );
    await click(marcOpenDay || dayOptions(marc.document)[0]);
    const marcTimes = timeButtons(marc.document).map((el) => (el.textContent || '').trim());
    expect(marcTimes).toContain(bookedTime);
  });
});
