import { HAIRDRESSERS, OPENING_HOURS, SALON_NAME, SERVICES, WELCOME } from './data.js';
import {
  comingDays,
  formatDay,
  formatShortDay,
  formatTime,
  freeHairdressers,
  freeStartTimes,
  fromDateKey,
  isHairdresserFree,
  isOpenDay,
  toDateKey
} from './schedule.js';
import {
  isStorageAvailable,
  loadAppointments,
  loadConfirmationId,
  saveAppointments,
  saveConfirmationId
} from './storage.js';

const savedAppointments = loadAppointments();
const savedConfirmationId = loadConfirmationId();
const hasSavedConfirmation =
  savedConfirmationId !== null &&
  savedAppointments.some((appointment) => appointment.id === savedConfirmationId);

const state = {
  view: hasSavedConfirmation ? 'confirmation' : 'services',
  serviceId: null,
  hairdresserId: null,
  dateKey: null,
  startMinute: null,
  clientName: '',
  clientPhone: '',
  error: '',
  message: '',
  confirmationId: hasSavedConfirmation ? savedConfirmationId : null,
  appointments: savedAppointments
};

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function selectedService() {
  return SERVICES.find((service) => service.id === state.serviceId) || null;
}

function hairdresserName(id) {
  if (id === 'any') return 'Any hairdresser';
  const match = HAIRDRESSERS.find((hairdresser) => hairdresser.id === id);
  return match ? match.name : '';
}

function currentAppointments() {
  return isStorageAvailable() ? loadAppointments() : state.appointments;
}

function sortedAppointments() {
  return [...state.appointments].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    return a.startMinute - b.startMinute;
  });
}

function appointmentSummary(appointment) {
  const service = SERVICES.find((item) => item.id === appointment.serviceId);
  const date = fromDateKey(appointment.date);
  const price = service ? `CHF ${service.price}` : '';
  const serviceName = service ? service.name : 'Appointment';
  return `
    <article class="appointment-card">
      <p class="appointment-title">${escapeHtml(serviceName)} with ${escapeHtml(hairdresserName(appointment.hairdresserId))}</p>
      <p>${escapeHtml(formatDay(date))}</p>
      <p>${formatTime(appointment.startMinute)}–${formatTime(appointment.endMinute)} · ${price}</p>
      <p>${escapeHtml(appointment.clientName)}</p>
    </article>
  `;
}

function headerHtml() {
  return `
    <header class="site-header">
      <span class="brand">${SALON_NAME}</span>
      <button type="button" class="link-button" data-action="appointments">My appointments</button>
    </header>
  `;
}

function savedAppointmentsHtml() {
  const appointments = sortedAppointments();
  if (appointments.length === 0) return '';
  return `
    <section class="saved-appointments">
      <h2>Your appointments</h2>
      ${appointments.map(appointmentSummary).join('')}
    </section>
  `;
}

function servicesView() {
  const cards = SERVICES.map((service) => {
    const selected = state.serviceId === service.id;
    return `
      <button type="button" class="service-card${selected ? ' selected' : ''}" data-service="${service.id}" aria-pressed="${selected}">
        <span class="service-name">${service.name}</span>
        <span class="service-meta">${service.durationMinutes} min · CHF ${service.price}</span>
      </button>
    `;
  }).join('');

  return `
    <main>
      <section class="intro">
        <h1>${SALON_NAME}</h1>
        <p>${WELCOME}</p>
        <h2>Choose a service</h2>
        <div class="services">${cards}</div>
        ${state.message ? `<p class="notice" role="status">${escapeHtml(state.message)}</p>` : ''}
        <button type="button" class="primary" data-action="to-hairdressers" ${state.serviceId ? '' : 'disabled'}>Continue</button>
      </section>
      ${savedAppointmentsHtml()}
    </main>
  `;
}

function hairdressersView() {
  const service = selectedService();
  const options = HAIRDRESSERS.map((hairdresser) => {
    const selected = state.hairdresserId === hairdresser.id;
    return `
      <button type="button" class="hairdresser-option${selected ? ' selected' : ''}" data-hairdresser="${hairdresser.id}" aria-pressed="${selected}">
        ${hairdresser.name}
      </button>
    `;
  }).join('');
  const anySelected = state.hairdresserId === 'any';

  return `
    <main>
      <section>
        <h1>Choose a hairdresser</h1>
        <p>${escapeHtml(service ? service.name : 'Service')} · ${service ? service.durationMinutes : 0} min · CHF ${service ? service.price : 0}</p>
        <div class="hairdressers">
          ${options}
          <button type="button" class="hairdresser-option${anySelected ? ' selected' : ''}" data-hairdresser="any" aria-pressed="${anySelected}">
            Any hairdresser
          </button>
        </div>
        <div class="actions">
          <button type="button" class="secondary" data-action="back-services">Back</button>
          <button type="button" class="primary" data-action="to-days" ${state.hairdresserId ? '' : 'disabled'}>See times</button>
        </div>
      </section>
    </main>
  `;
}

function bookingFormHtml(service, date, startMinute) {
  const endMinute = startMinute + service.durationMinutes;
  return `
    <form class="booking-form" novalidate>
      <h2>Your details</h2>
      <p class="summary-line">
        ${service.name} with ${hairdresserName(state.hairdresserId)}, ${formatDay(date)},
        ${formatTime(startMinute)}–${formatTime(endMinute)}, CHF ${service.price}
      </p>
      <label for="client-name">Your name</label>
      <input id="client-name" name="name" type="text" autocomplete="name" value="${escapeHtml(state.clientName)}" />
      <label for="client-phone">Phone number</label>
      <input id="client-phone" name="phone" type="tel" autocomplete="tel" value="${escapeHtml(state.clientPhone)}" />
      ${state.error ? `<p class="error" role="alert">${escapeHtml(state.error)}</p>` : ''}
      <button type="button" class="primary" data-action="confirm">Confirm appointment</button>
    </form>
  `;
}

function daysView(now) {
  const service = selectedService();
  if (!service) return servicesView();

  const days = comingDays(now).map((date) => {
    const key = toDateKey(date);
    const open = isOpenDay(date);
    const selected = state.dateKey === key;
    return `
      <button type="button" class="day ${open ? 'open' : 'closed'}${selected ? ' selected' : ''}" data-day="${key}" ${open ? '' : 'disabled aria-disabled="true"'}>
        ${formatDay(date)}${open ? '' : ' · Closed'}
      </button>
    `;
  }).join('');

  let timesHtml = '';
  if (state.dateKey) {
    const date = fromDateKey(state.dateKey);
    const times = freeStartTimes({
      date,
      service,
      hairdresserId: state.hairdresserId,
      appointments: state.appointments,
      now
    });
    const buttons = times.map((start) => {
      const selected = state.startMinute === start;
      return `
        <button type="button" class="time-slot${selected ? ' selected' : ''}" data-time="${start}" aria-pressed="${selected}">
          ${formatTime(start)}
        </button>
      `;
    }).join('');

    timesHtml = `
      <section class="times-section">
        <h2>Free start times</h2>
        <div class="times">${buttons}</div>
        <p class="hint">Only times when the hairdresser is working, the service ends by closing time and nothing else is booked are shown.</p>
        ${times.length === 0 ? '<p class="no-times">No free times left on this day.</p>' : ''}
        ${state.startMinute !== null ? bookingFormHtml(service, date, state.startMinute) : ''}
      </section>
    `;
  }

  return `
    <main>
      <section>
        <h1>Choose a day and time</h1>
        <p>${service.name} with ${hairdresserName(state.hairdresserId)}</p>
        ${state.message ? `<p class="notice" role="alert">${escapeHtml(state.message)}</p>` : ''}
        <div class="days">${days}</div>
        ${timesHtml}
        <div class="actions">
          <button type="button" class="secondary" data-action="back-hairdressers">Back</button>
        </div>
      </section>
    </main>
  `;
}

function confirmationView() {
  const appointment = state.appointments.find((item) => item.id === state.confirmationId);
  if (!appointment) {
    state.view = 'services';
    return servicesView();
  }
  const service = SERVICES.find((item) => item.id === appointment.serviceId);
  const date = fromDateKey(appointment.date);
  const serviceName = service ? service.name : 'Appointment';
  const price = service ? `CHF ${service.price}` : '';

  return `
    <main>
      <section class="confirmation">
        <h1>Appointment confirmed</h1>
        <dl>
          <dt>Service</dt><dd>${escapeHtml(serviceName)}</dd>
          <dt>Hairdresser</dt><dd>${escapeHtml(hairdresserName(appointment.hairdresserId))}</dd>
          <dt>Day</dt><dd>${escapeHtml(formatDay(date))}</dd>
          <dt>Time</dt><dd>${formatTime(appointment.startMinute)}–${formatTime(appointment.endMinute)}</dd>
          <dt>Price</dt><dd>${price}</dd>
          <dt>Name</dt><dd>${escapeHtml(appointment.clientName)}</dd>
          <dt>Phone</dt><dd>${escapeHtml(appointment.clientPhone)}</dd>
        </dl>
        <p>Please arrive a few minutes before ${formatTime(appointment.startMinute)}.</p>
        <div class="actions">
          <button type="button" class="primary" data-action="book-another">Book another appointment</button>
          <button type="button" class="secondary" data-action="cancel-appointment" data-id="${escapeHtml(appointment.id)}">Cancel appointment</button>
        </div>
      </section>
    </main>
  `;
}

function appointmentsView() {
  const appointments = sortedAppointments();
  const list = appointments.length
    ? appointments.map((appointment) => {
        const service = SERVICES.find((item) => item.id === appointment.serviceId);
        const date = fromDateKey(appointment.date);
        const serviceName = service ? service.name : 'Appointment';
        const price = service ? `CHF ${service.price}` : '';
        return `
          <article class="appointment-card">
            <p class="appointment-title">${escapeHtml(serviceName)} with ${escapeHtml(hairdresserName(appointment.hairdresserId))}</p>
            <p>${escapeHtml(formatShortDay(date))} · ${formatTime(appointment.startMinute)}–${formatTime(appointment.endMinute)} · ${price}</p>
            <p>${escapeHtml(appointment.clientName)}</p>
            <button type="button" class="secondary" data-action="cancel-appointment" data-id="${escapeHtml(appointment.id)}">Cancel</button>
          </article>
        `;
      }).join('')
    : '<p>No appointments yet.</p>';

  return `
    <main>
      <section>
        <h1>Your appointments</h1>
        ${list}
        <button type="button" class="primary" data-action="book-another">New appointment</button>
      </section>
    </main>
  `;
}

function attachEvents(app, now) {
  app.querySelectorAll('[data-service]').forEach((button) => {
    button.addEventListener('click', () => {
      const id = button.getAttribute('data-service');
      button.setAttribute('aria-pressed', 'true');
      button.classList.add('selected');
      state.serviceId = id;
      state.hairdresserId = null;
      state.dateKey = null;
      state.startMinute = null;
      state.error = '';
      state.message = '';
      render();
    });
  });

  app.querySelectorAll('[data-hairdresser]').forEach((button) => {
    button.addEventListener('click', () => {
      const id = button.getAttribute('data-hairdresser');
      button.setAttribute('aria-pressed', 'true');
      button.classList.add('selected');
      state.hairdresserId = id;
      state.dateKey = null;
      state.startMinute = null;
      state.error = '';
      state.message = '';
      render();
    });
  });

  app.querySelectorAll('[data-day]').forEach((button) => {
    button.addEventListener('click', () => {
      if (button.disabled) return;
      state.dateKey = button.getAttribute('data-day');
      state.startMinute = null;
      state.error = '';
      state.message = '';
      render();
    });
  });

  app.querySelectorAll('[data-time]').forEach((button) => {
    button.addEventListener('click', () => {
      const value = Number(button.getAttribute('data-time'));
      button.setAttribute('aria-pressed', 'true');
      button.classList.add('selected');
      state.startMinute = value;
      state.error = '';
      state.message = '';
      render();
    });
  });

  const form = app.querySelector('.booking-form');
  if (form) {
    form.addEventListener('input', () => {
      state.clientName = form.querySelector('#client-name').value;
      state.clientPhone = form.querySelector('#client-phone').value;
    });
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      confirmBooking();
    });
  }

  app.querySelectorAll('[data-action]').forEach((button) => {
    button.addEventListener('click', () => {
      const action = button.getAttribute('data-action');
      if (action === 'to-hairdressers') {
        if (!state.serviceId) return;
        state.view = 'hairdressers';
        state.error = '';
        state.message = '';
        render();
      } else if (action === 'back-services') {
        state.view = 'services';
        render();
      } else if (action === 'to-days') {
        if (!state.hairdresserId) return;
        state.view = 'days';
        state.error = '';
        state.message = '';
        render();
      } else if (action === 'back-hairdressers') {
        state.view = 'hairdressers';
        state.dateKey = null;
        state.startMinute = null;
        state.error = '';
        state.message = '';
        render();
      } else if (action === 'confirm') {
        confirmBooking();
      } else if (action === 'book-another') {
        resetBooking();
        state.view = 'services';
        state.message = '';
        render();
      } else if (action === 'cancel-appointment') {
        cancelAppointment(button.getAttribute('data-id'));
      } else if (action === 'appointments') {
        state.view = 'appointments';
        state.error = '';
        state.message = '';
        render();
      }
    });
  });
}

function resetBooking() {
  state.serviceId = null;
  state.hairdresserId = null;
  state.dateKey = null;
  state.startMinute = null;
  state.clientName = '';
  state.clientPhone = '';
  state.error = '';
  state.confirmationId = null;
  saveConfirmationId(null);
}

function confirmBooking() {
  const form = document.querySelector('.booking-form');
  const nameInput = form ? form.querySelector('#client-name') : null;
  const phoneInput = form ? form.querySelector('#client-phone') : null;
  const name = (nameInput ? nameInput.value : state.clientName).trim();
  const phone = (phoneInput ? phoneInput.value : state.clientPhone).trim();
  state.clientName = name;
  state.clientPhone = phone;

  if (!name && !phone) {
    state.error = 'Please enter your name and phone number.';
    render();
    return;
  }
  if (!name) {
    state.error = 'Please enter your name.';
    render();
    return;
  }
  if (!phone) {
    state.error = 'Please enter your phone number.';
    render();
    return;
  }

  const service = selectedService();
  if (!service || !state.dateKey || state.startMinute === null) return;

  const now = new Date();
  const latest = currentAppointments();
  state.appointments = latest;
  const date = fromDateKey(state.dateKey);
  const endMinute = state.startMinute + service.durationMinutes;
  const todayKey = toDateKey(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const comingDateKeys = comingDays(now).map(toDateKey);
  const stillBookable =
    isOpenDay(date) &&
    comingDateKeys.includes(state.dateKey) &&
    endMinute <= OPENING_HOURS.closesAt &&
    !(state.dateKey === todayKey && state.startMinute < nowMinutes);

  if (!stillBookable) {
    state.startMinute = null;
    state.message = 'This time is no longer free. Please choose another time.';
    render();
    return;
  }

  let hairdresserId = state.hairdresserId;

  if (hairdresserId === 'any') {
    const free = freeHairdressers(latest, state.dateKey, state.startMinute, endMinute);
    if (free.length === 0) {
      state.startMinute = null;
      state.message = 'This time is no longer free. Please choose another time.';
      render();
      return;
    }
    hairdresserId = free[0].id;
  } else if (!isHairdresserFree(latest, hairdresserId, state.dateKey, state.startMinute, endMinute)) {
    state.startMinute = null;
    state.message = 'This time is no longer free. Please choose another time.';
    render();
    return;
  }

  const appointment = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    serviceId: service.id,
    hairdresserId,
    date: state.dateKey,
    startMinute: state.startMinute,
    endMinute,
    clientName: name,
    clientPhone: phone,
    createdAt: new Date().toISOString()
  };

  const updated = [...latest, appointment];
  saveAppointments(updated);
  state.appointments = updated;
  saveConfirmationId(appointment.id);
  state.confirmationId = appointment.id;
  state.error = '';
  state.message = '';
  state.view = 'confirmation';
  render();
}

function cancelAppointment(id) {
  const updated = currentAppointments().filter((appointment) => appointment.id !== id);
  saveAppointments(updated);
  state.appointments = updated;
  state.confirmationId = null;
  resetBooking();
  state.message = 'Appointment cancelled.';
  state.view = 'services';
  render();
}

function render() {
  const app = document.getElementById('app');
  if (!app) return;
  const now = new Date();
  let content;
  if (state.view === 'hairdressers') content = hairdressersView();
  else if (state.view === 'days') content = daysView(now);
  else if (state.view === 'confirmation') content = confirmationView();
  else if (state.view === 'appointments') content = appointmentsView();
  else content = servicesView();

  app.innerHTML = `${headerHtml()}${content}`;
  attachEvents(app, now);
}

render();
