// Free half-hour time slots for the salon.
// The salon is open Tuesday to Saturday, 9:00 to 18:00. Slots are offered
// from today through the day two weeks ahead, so the last offered day is
// exactly 14 days after today.

const SLOT_MINUTES = 30;
const OPEN_HOUR = 9;
const CLOSE_HOUR = 18;
const FIRST_OPEN_DAY = 2; // Tuesday
const LAST_OPEN_DAY = 6; // Saturday
const DAYS_AHEAD = 15;

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
}

// All half-hour slots on open days between today and two weeks ahead, as ISO strings.
export function generateSlots(today = new Date()) {
  const slots = [];
  const start = startOfDay(today);
  const now = today.getTime();

  for (let dayOffset = 0; dayOffset < DAYS_AHEAD; dayOffset += 1) {
    const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + dayOffset);
    const weekday = day.getDay();
    if (weekday < FIRST_OPEN_DAY || weekday > LAST_OPEN_DAY) continue;

    for (let minutes = OPEN_HOUR * 60; minutes < CLOSE_HOUR * 60; minutes += SLOT_MINUTES) {
      const slot = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minutes);
      // Slots that already started are not offered.
      if (slot.getTime() < now) continue;
      slots.push(slot.toISOString());
    }
  }

  return slots;
}

// Whether a half-hour slot overlaps a booking that starts at bookingStart and lasts lengthMinutes.
export function slotOverlapsBooking(slot, bookingStart, lengthMinutes) {
  const slotStart = new Date(slot).getTime();
  const slotEnd = slotStart + SLOT_MINUTES * 60 * 1000;
  const bookingStartTime = new Date(bookingStart).getTime();
  const bookingEndTime = bookingStartTime + lengthMinutes * 60 * 1000;
  return slotStart < bookingEndTime && bookingStartTime < slotEnd;
}

// The slots that remain free for one hairdresser, given all bookings.
export function filterFreeSlots(slots, bookings, hairdresser) {
  const taken = bookings.filter((booking) => booking.hairdresser === hairdresser);
  return slots.filter(
    (slot) => !taken.some((booking) => slotOverlapsBooking(slot, booking.start, booking.lengthMinutes))
  );
}
