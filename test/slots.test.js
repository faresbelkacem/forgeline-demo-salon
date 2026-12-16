// Tests for the free half-hour time slots the client can book.
// The plan says: half-hour slots from today up to two weeks ahead, Tuesday to
// Saturday, 9:00 to 18:00. A booking blocks every overlapping half-hour slot
// for the chosen hairdresser.
import { describe, it, expect } from 'vitest';
import { generateSlots, filterFreeSlots, slotOverlapsBooking } from '../src/slots.js';

// Build a Date at local midnight for a y/m/d so the tests are deterministic.
function localDate(y, m, d) {
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

// 2026-01-06 is a Tuesday — a stable "today" for the slot tests.
const TODAY = localDate(2026, 1, 6);

describe('free time slots', () => {
  // c3: only half-hour slots on Tuesday to Saturday, between 9:00 and 18:00.
  it('c3: only produces half-hour slots on Tuesday to Saturday between 9:00 and 18:00', () => {
    const slots = generateSlots(TODAY, []);
    expect(slots.length).toBeGreaterThan(0);
    for (const slot of slots) {
      const date = new Date(slot);
      const day = date.getDay();
      expect(day).toBeGreaterThanOrEqual(2);
      expect(day).toBeLessThanOrEqual(6);
      const minutes = date.getHours() * 60 + date.getMinutes();
      expect(minutes).toBeGreaterThanOrEqual(9 * 60);
      expect(minutes).toBeLessThanOrEqual(17 * 60 + 30);
      expect(minutes % 30).toBe(0);
    }
  });

  // c3: slots start from today and reach up to two weeks ahead.
  it('c3: starts from today and reaches up to two weeks ahead', () => {
    const slots = generateSlots(TODAY, []);
    expect(new Date(slots[0]).getTime()).toBeGreaterThanOrEqual(TODAY.getTime());
    const limit = new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() + 15, 0, 0, 0, 0);
    for (const slot of slots) {
      expect(new Date(slot).getTime()).toBeLessThan(limit.getTime());
    }
    const days = [...new Set(slots.map((slot) => new Date(slot).toDateString()))];
    expect(days.length).toBeGreaterThan(1);
    expect(new Date(slots[slots.length - 1]).getTime() - new Date(slots[0]).getTime()).toBeGreaterThanOrEqual(12 * 24 * 60 * 60 * 1000);
  });

  // c3: today is a Tuesday, so the 9:00 half-hour slot on today is offered.
  it('c3: includes today at 9:00 when today is open', () => {
    const slots = generateSlots(TODAY, []);
    const nine = slots.find((slot) => {
      const d = new Date(slot);
      return d.toDateString() === TODAY.toDateString() && d.getHours() === 9 && d.getMinutes() === 0;
    });
    expect(nine).toBeDefined();
  });

  // c4: a slot already booked for the chosen hairdresser is not shown as free.
  it('c4: a half-hour slot already booked is not shown as free', () => {
    const slots = generateSlots(TODAY, []);
    const target = slots[0];
    const bookings = [{ hairdresser: 'Anna', start: new Date(target).toISOString(), lengthMinutes: 30 }];
    const free = filterFreeSlots(slots, bookings, 'Anna');
    expect(free.map((s) => new Date(s).getTime())).not.toContain(new Date(target).getTime());
    const otherFree = filterFreeSlots(slots, bookings, 'Ben');
    expect(otherFree.map((s) => new Date(s).getTime())).toContain(new Date(target).getTime());
  });

  // c4: a booking blocks every overlapping half-hour slot for that hairdresser.
  it('c4: a longer booking blocks every overlapping half-hour slot', () => {
    const slots = generateSlots(TODAY, []);
    const first = new Date(slots[0]);
    const start = first.toISOString();
    const bookings = [{ hairdresser: 'Anna', start, lengthMinutes: 60 }];
    const free = filterFreeSlots(slots, bookings, 'Anna');
    const blocked = [];
    for (const slot of slots) {
      const t = new Date(slot).getTime();
      if (t >= first.getTime() && t < first.getTime() + 60 * 60 * 1000) blocked.push(t);
    }
    expect(blocked.length).toBeGreaterThanOrEqual(2);
    for (const t of blocked) {
      expect(free.map((s) => new Date(s).getTime())).not.toContain(t);
    }
    expect(slotOverlapsBooking(slots[0], new Date(first.getTime() - 30 * 60 * 1000).toISOString(), 60)).toBe(true);
  });
});