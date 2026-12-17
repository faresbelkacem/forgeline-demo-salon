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
  pageText,
  storageDump
} from './helpers.js';

function moveClockTo(window, dateKey, hours, minutes) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const CurrentDate = window.Date;
  const target = new CurrentDate(year, month - 1, day, hours, minutes, 0, 0);
  window.Date = class extends CurrentDate {
    constructor(...args) {
      if (args.length === 0) super(target.getTime());
      else super(...args);
    }
    static now() {
      return target.getTime();
    }
  };
}

describe('confirming checks the chosen start time again', () => {
  it('refuses a start time that has already passed and shows the free times again', async () => {
    const site = await renderSite();
    const { document, window } = site;

    await click(serviceCards(document)[0]);
    await click(buttonByText(document, /next|continue/i));
    await click(hairdresserOptions(document)[0]);
    await click(buttonByText(document, /next|continue|choose time|see times/i));

    const openDay = dayOptions(document).find(
      (el) => !/closed|disabled/i.test((el.getAttribute('class') || '') + el.getAttribute('aria-disabled'))
    );
    await click(openDay);
    const dayKey = openDay.getAttribute('data-day');
    await click(timeButtons(document)[0]);

    fillInput(document, /name/i, 'Rita Meier');
    fillInput(document, /phone|telephone|mobile/i, '079 123 45 67');

    // Time passes while the client types: the chosen start time is now in the past.
    moveClockTo(window, dayKey, 10, 0);

    await click(buttonByText(document, /confirm|book|finish|reserve/i));

    expect(pageText(document)).toMatch(/no longer free/i);
    expect(storageDump(window)).toBe('');
    expect(timeButtons(document).length).toBeGreaterThan(0);
  });
});
