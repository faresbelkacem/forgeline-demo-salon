// Hair salon booking module.
// A client picks a service, a hairdresser who can do it, and a free time,
// then books the visit. Only times a hairdresser is actually free are offered.

export interface Service {
  id: string;
  name: string;
  durationMinutes: number;
  priceCents: number;
}

export interface Hairdresser {
  id: string;
  name: string;
  serviceIds: string[];
  workingDays?: string[]; // "monday".."sunday". Undefined means all days.
}

export interface DayHours {
  open: string;   // "HH:MM" local time
  close: string;  // "HH:MM" local time
}

export interface OpeningHours {
  monday: DayHours | null;
  tuesday: DayHours | null;
  wednesday: DayHours | null;
  thursday: DayHours | null;
  friday: DayHours | null;
  saturday: DayHours | null;
  sunday: DayHours | null;
}

export interface SalonConfig {
  name: string;
  address: string;
  phone: string;
  services: Service[];
  hairdressers: Hairdresser[];
  openingHours: OpeningHours;
}

export interface Overview {
  name: string;
  address: string;
  phone: string;
  services: Service[];
  hairdressers: Hairdresser[];
  openingHours: OpeningHours;
}

export interface Slot {
  start: Date;
}

export interface Summary {
  service?: Service;
  hairdresser?: Hairdresser;
  start?: Date;
}

export interface BookingConfirmation {
  bookingNumber: string;
  service: Service;
  hairdresser: Hairdresser;
  start: Date;
  durationMinutes: number;
  priceCents: number;
  salon: { address: string; phone: string };
}

export interface BookingInput {
  serviceId: string;
  hairdresserId: string;
  start: Date;
  clientName: string;
  clientPhone: string;
}

export interface BookingResult {
  ok: boolean;
  message?: string;
  confirmation?: BookingConfirmation;
}

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] as const;

function dayKey(date: Date): string {
  return DAYS[date.getDay()] ?? "sunday";
}

function parseTime(value: string): number {
  const parts = value.split(":").map(Number);
  const hours = parts[0] ?? 0;
  const minutes = parts[1] ?? 0;
  return hours * 60 + minutes;
}

function workingDayMinutes(open: string, close: string): [number, number] {
  return [parseTime(open), parseTime(close)];
}

function startsOnWorkingDay(hairdresser: Hairdresser, day: string): boolean {
  if (hairdresser.workingDays === undefined) {
    return true;
  }
  return hairdresser.workingDays.includes(day);
}

export function createSalonBooking(config: SalonConfig): SalonBooking {
  const servicesById = new Map(config.services.map((s) => [s.id, s]));
  const hairdressersById = new Map(config.hairdressers.map((h) => [h.id, h]));
  const booked: { start: Date; end: Date }[] = [];

  let chosenService: Service | undefined;
  let chosenHairdresser: Hairdresser | undefined;
  let chosenStart: Date | undefined;

  function overview(): Overview {
    return {
      name: config.name,
      address: config.address,
      phone: config.phone,
      services: [...config.services],
      hairdressers: [...config.hairdressers],
      openingHours: config.openingHours,
    };
  }

  function chooseService(serviceId: string): void {
    chosenService = servicesById.get(serviceId);
    chosenHairdresser = undefined;
    chosenStart = undefined;
  }

  function availableHairdressers(): Hairdresser[] {
    if (chosenService === undefined) {
      return [];
    }
    return config.hairdressers.filter((h) => h.serviceIds.includes(chosenService!.id));
  }

  function chooseHairdresser(hairdresserId: string): void {
    chosenHairdresser = hairdressersById.get(hairdresserId);
    chosenStart = undefined;
  }

  function offerSlots(service: Service, hairdresser: Hairdresser, day: Date): Slot[] {
    const dayString = dayKey(day);
    const dayHours = config.openingHours[dayString as keyof OpeningHours];
    if (dayHours === null) {
      return [];
    }

    if (!startsOnWorkingDay(hairdresser, dayString)) {
      return [];
    }

    const [openMinutes, closeMinutes] = workingDayMinutes(dayHours.open, dayHours.close);
    const dayStart = new Date(day);
    dayStart.setHours(0, 0, 0, 0);

    const slots: Slot[] = [];
    let minutes = openMinutes;
    while (minutes + service.durationMinutes <= closeMinutes) {
      const start = new Date(dayStart.getTime() + minutes * 60 * 1000);
      const end = new Date(start.getTime() + service.durationMinutes * 60 * 1000);
      const clash = booked.some((b) => start.getTime() < b.end.getTime() && end.getTime() > b.start.getTime());
      if (!clash) {
        slots.push({ start });
      }
      minutes += 30;
    }
    return slots;
  }

  function freeSlots(day: Date): Slot[] {
    if (chosenService === undefined || chosenHairdresser === undefined) {
      return [];
    }
    return offerSlots(chosenService, chosenHairdresser, day);
  }

  function chooseTime(start: Date): void {
    chosenStart = new Date(start.getTime());
  }

  function summary(): Summary {
    return {
      service: chosenService,
      hairdresser: chosenHairdresser,
      start: chosenStart,
    };
  }

  function book(input: BookingInput): BookingConfirmation {
    const result = tryBook(input);
    if (result.ok && result.confirmation) {
      return result.confirmation;
    }
    throw new Error(result.message ?? "booking failed");
  }

  function tryBook(input: BookingInput): BookingResult {
    const name = (input.clientName ?? "").trim();
    const phone = (input.clientPhone ?? "").trim();
    if (name === "") {
      return { ok: false, message: "A name is required." };
    }
    if (phone === "") {
      return { ok: false, message: "A phone number is required." };
    }

    const service = servicesById.get(input.serviceId);
    const hairdresser = hairdressersById.get(input.hairdresserId);
    if (service === undefined || hairdresser === undefined) {
      return { ok: false, message: "Service or hairdresser not found." };
    }

    const dayStart = new Date(input.start);
    dayStart.setHours(0, 0, 0, 0);
    const offered = offerSlots(service, hairdresser, dayStart).some(
      (slot) => slot.start.getTime() === input.start.getTime(),
    );
    if (!offered) {
      return { ok: false, message: "That hour is not offered or is already booked. Please pick another time." };
    }

    const start = new Date(input.start.getTime());
    const end = new Date(start.getTime() + service.durationMinutes * 60 * 1000);
    const clash = booked.some((b) => start.getTime() < b.end.getTime() && end.getTime() > b.start.getTime());
    if (clash) {
      return { ok: false, message: "That hour is no longer free. Please pick another time." };
    }

    booked.push({ start, end });
    const bookingNumber = `SB-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const confirmation: BookingConfirmation = {
      bookingNumber,
      service,
      hairdresser,
      start,
      durationMinutes: service.durationMinutes,
      priceCents: service.priceCents,
      salon: { address: config.address, phone: config.phone },
    };
    return { ok: true, confirmation };
  }

  return {
    overview,
    chooseService,
    availableHairdressers,
    chooseHairdresser,
    freeSlots,
    chooseTime,
    summary,
    book,
    tryBook,
  };
}

export interface SalonBooking {
  overview(): Overview;
  chooseService(serviceId: string): void;
  availableHairdressers(): Hairdresser[];
  chooseHairdresser(hairdresserId: string): void;
  freeSlots(day: Date): Slot[];
  chooseTime(start: Date): void;
  summary(): Summary;
  book(input: BookingInput): BookingConfirmation;
  tryBook(input: BookingInput): BookingResult;
}
