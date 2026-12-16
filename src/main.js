import { services, hairdressers } from './data.js';
import { generateSlots, filterFreeSlots } from './slots.js';
import { saveBooking, bookingConfirmation, listBookings } from './bookings.js';

const app = document.getElementById('app');

let state = {
  step: 'service',
  selectedService: null,
  selectedHairdresser: null,
  selectedSlot: null,
};

function render() {
  app.innerHTML = '';
  const heading = document.createElement('h1');
  heading.textContent = 'Hair Salon Booking';
  app.appendChild(heading);

  if (state.step === 'service') renderServices();
  else if (state.step === 'hairdresser') renderHairdressers();
  else if (state.step === 'slot') renderSlots();
  else if (state.step === 'confirmation') renderConfirmation();
}

function renderServices() {
  const heading = document.createElement('h2');
  heading.textContent = 'Choose a service';
  app.appendChild(heading);

  const list = document.createElement('ul');
  list.setAttribute('role', 'list');
  for (const service of services) {
    const li = document.createElement('li');
    const button = document.createElement('button');
    button.textContent = `${service.name} — ${service.lengthMinutes} min — CHF ${service.price.toFixed(2)}`;
    button.addEventListener('click', () => {
      state.selectedService = service;
      state.step = 'hairdresser';
      render();
    });
    li.appendChild(button);
    list.appendChild(li);
  }
  app.appendChild(list);
}

function renderHairdressers() {
  const heading = document.createElement('h2');
  heading.textContent = `Service: ${state.selectedService.name}`;
  app.appendChild(heading);

  const subheading = document.createElement('h3');
  subheading.textContent = 'Choose a hairdresser';
  app.appendChild(subheading);

  const list = document.createElement('ul');
  list.setAttribute('role', 'list');
  for (const hairdresser of hairdressers) {
    const li = document.createElement('li');
    const button = document.createElement('button');
    button.textContent = hairdresser.name;
    button.addEventListener('click', () => {
      state.selectedHairdresser = hairdresser;
      state.step = 'slot';
      render();
    });
    li.appendChild(button);
    list.appendChild(li);
  }
  app.appendChild(list);
}

function renderSlots() {
  const heading = document.createElement('h2');
  heading.textContent = `Service: ${state.selectedService.name} — Hairdresser: ${state.selectedHairdresser.name}`;
  app.appendChild(heading);

  const slots = generateSlots(new Date());
  const bookings = listBookings();
  const free = filterFreeSlots(slots, bookings, state.selectedHairdresser.name);

  if (free.length === 0) {
    const p = document.createElement('p');
    p.textContent = 'No free slots are available for this hairdresser in the next two weeks.';
    app.appendChild(p);
  } else {
    const subheading = document.createElement('h3');
    subheading.textContent = 'Choose a free time slot';
    app.appendChild(subheading);

    const list = document.createElement('ul');
    list.setAttribute('role', 'list');
    for (const slot of free) {
      const li = document.createElement('li');
      const date = new Date(slot);
      const label = `${date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} at ${date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}`;
      const button = document.createElement('button');
      button.textContent = label;
      button.addEventListener('click', () => {
        state.selectedSlot = slot;
        state.step = 'confirmation';
        render();
      });
      li.appendChild(button);
      list.appendChild(li);
    }
    app.appendChild(list);
  }

  const back = document.createElement('button');
  back.textContent = 'Back';
  back.addEventListener('click', () => {
    state.step = 'hairdresser';
    render();
  });
  app.appendChild(back);
}

function renderConfirmation() {
  const booking = {
    service: state.selectedService.name,
    hairdresser: state.selectedHairdresser.name,
    start: state.selectedSlot,
    lengthMinutes: state.selectedService.lengthMinutes,
  };
  saveBooking(booking);

  const heading = document.createElement('h2');
  heading.textContent = 'Booking confirmed';
  app.appendChild(heading);

  const message = document.createElement('p');
  message.textContent = bookingConfirmation(booking);
  app.appendChild(message);

  const back = document.createElement('button');
  back.textContent = 'Book another appointment';
  back.addEventListener('click', () => {
    state = { step: 'service', selectedService: null, selectedHairdresser: null, selectedSlot: null };
    render();
  });
  app.appendChild(back);
}

render();
