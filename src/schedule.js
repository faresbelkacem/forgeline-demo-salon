import { HAIRDRESSERS, OPENING_HOURS } from './data.js';

export function pad(value) {
  return String(value).padStart(2, '0');
}

export function toDateKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function fromDateKey(key) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function addDays(date, amount) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
}

export function isOpenDay(date) {
  const weekday = date.getDay();
  return weekday >= OPENING_HOURS.firstDay && weekday <= OPENING_HOURS.lastDay;
}

export function comingDays(now) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Array.from({ length: 14 }, (_, index) => addDays(today, index));
}

export function formatTime(minutes) {
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

export function formatDay(date) {
  return date.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

export function formatShortDay(date) {
  return date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function overlaps(booking, hairdresserId, dateKey, start, end) {
  return (
    booking.hairdresserId === hairdresserId &&
    booking.date === dateKey &&
    start < booking.endMinute &&
    end > booking.startMinute
  );
}

export function isHairdresserFree(appointments, hairdresserId, dateKey, start, end) {
  return !appointments.some((booking) => overlaps(booking, hairdresserId, dateKey, start, end));
}

export function freeHairdressers(appointments, dateKey, start, end) {
  return HAIRDRESSERS.filter((hairdresser) =>
    isHairdresserFree(appointments, hairdresser.id, dateKey, start, end)
  );
}

export function freeStartTimes({ date, service, hairdresserId, appointments, now }) {
  if (!isOpenDay(date)) return [];

  const dateKey = toDateKey(date);
  const todayKey = toDateKey(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const end = OPENING_HOURS.closesAt;
  const times = [];

  for (
    let start = OPENING_HOURS.opensAt;
    start + service.durationMinutes <= end;
    start += 30
  ) {
    if (dateKey === todayKey && start < nowMinutes) continue;

    const finish = start + service.durationMinutes;
    if (hairdresserId === 'any') {
      if (freeHairdressers(appointments, dateKey, start, finish).length > 0) {
        times.push(start);
      }
    } else if (isHairdresserFree(appointments, hairdresserId, dateKey, start, finish)) {
      times.push(start);
    }
  }

  return times;
}
