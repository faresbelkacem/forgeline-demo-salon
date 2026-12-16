// Bookings kept in the browser's local storage so they survive a page refresh.

const STORAGE_KEY = 'salon_bookings';

export function saveBooking(booking) {
  const bookings = readRaw();
  bookings.push(booking);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
  return booking;
}

export function listBookings() {
  return readRaw();
}

export function clearBookings() {
  localStorage.removeItem(STORAGE_KEY);
  return [];
}

export function bookingConfirmation(b) {
  const date = new Date(b.start);
  const dateString = date.toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const timeString = date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  return `Booked ${b.service} with ${b.hairdresser} on ${dateString} at ${timeString}.`;
}

function readRaw() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}
