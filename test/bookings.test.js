// Tests for bookings, the confirmation message and local-storage persistence.
//
// The plan says: a booking blocks every overlapping half-hour slot for the
// chosen hairdresser, and bookings are saved in the browser's local storage
// so they survive a page refresh.
//
// Contract used by these tests (one small logic file per concern):
//   src/bookings.js exports:
//     saveBooking(booking)      -> stores the booking in localStorage, returns it
//     listBookings()            -> reads all stored bookings back
//     clearBookings()           -> removes every stored booking
//     bookingConfirmation(b)    -> text naming service, hairdresser, date, time
//
// Criterion c5: the client picks a free slot and sees a confirmation with the
// service, hairdresser, date, and time.
// Criterion c6: after a booking is made, refreshing the page still shows the
// same booking and the booked slot is no longer free.
import { describe, it, expect, beforeEach } from 'vitest';
import { saveBooking, listBookings, clearBookings, bookingConfirmation } from '../src/bookings.js';

beforeEach(() => {
  localStorage.clear();
});

describe('bookings', () => {
  // c5: the confirmation text names the service, hairdresser, date and time.
  it('c5: the confirmation names the service, hairdresser, date, and time', () => {
    const booking = saveBooking({
      service: 'Haircut',
      hairdresser: 'Anna',
      start: '2026-01-06T09:00:00.000Z',
      lengthMinutes: 30,
    });
    const message = bookingConfirmation(booking);
    expect(message).toContain('Haircut');
    expect(message).toContain('Anna');
    expect(message).toContain('2026');
    expect(message).toMatch(/09:00/);
  });

  // c5: saving a booking keeps the service, hairdresser and start time.
  it('c5: saveBooking stores the service, hairdresser, and start time', () => {
    saveBooking({
      service: 'Coloring',
      hairdresser: 'Ben',
      start: '2026-01-07T10:30:00.000Z',
      lengthMinutes: 60,
    });
    const stored = listBookings();
    expect(stored).toHaveLength(1);
    expect(stored[0].service).toBe('Coloring');
    expect(stored[0].hairdresser).toBe('Ben');
    expect(stored[0].start).toBe('2026-01-07T10:30:00.000Z');
  });

  // c6: the booking lives in localStorage, so a fresh read after a "refresh"
  // still returns it.
  it('c6: a booking survives a refresh because it is in local storage', () => {
    const booking = saveBooking({
      service: 'Styling',
      hairdresser: 'Cara',
      start: '2026-01-06T11:00:00.000Z',
      lengthMinutes: 45,
    });
    // Simulate a refresh: read the raw storage the browser kept.
    const raw = localStorage.getItem('salon_bookings');
    expect(raw).toBeTruthy();
    expect(raw).toContain(booking.start);
    const again = listBookings();
    expect(again).toHaveLength(1);
    expect(again[0].service).toBe('Styling');
    expect(again[0].hairdresser).toBe('Cara');
    expect(again[0].start).toBe(booking.start);
  });

  // c6: clearing leaves nothing stored, so a fresh client starts empty.
  it('c6: clearBookings leaves nothing stored', () => {
    saveBooking({
      service: 'Waxing',
      hairdresser: 'Anna',
      start: '2026-01-06T09:00:00.000Z',
      lengthMinutes: 20,
    });
    expect(listBookings()).toHaveLength(1);
    expect(clearBookings()).toEqual([]);
    expect(listBookings()).toEqual([]);
  });
});