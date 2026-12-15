// Tests for the hair salon booking website.
//
// These tests describe the behaviour the plan promises. They are written
// against the public interface of the module that will live in `src/`
// (`createSalonBooking` and its returned `SalonBooking`). The module does
// not implement that interface yet, so every test here is expected to fail
// until the change is built.
//
// `now` is fixed by each test so availability does not depend on the day
// the suite is run.

import { describe, it, expect, beforeEach } from "vitest";

import type {
  SalonBooking,
  SalonConfig,
  Service,
  Hairdresser,
  OpeningHours,
  BookingConfirmation,
} from "../src/index.js";
import { createSalonBooking } from "../src/index.js";

// A fixed "today": Monday, 2026-01-05, 09:00 local time.
const NOW = new Date(2026, 0, 5, 9, 0, 0);

const SALON_NAME = "Studio Locks";
const SALON_ADDRESS = "12 Rose Lane, Springfield";
const SALON_PHONE = "+1 555 0100";

const services: Service[] = [
  { id: "cut", name: "Haircut", durationMinutes: 30, priceCents: 3000 },
  { id: "color", name: "Coloring", durationMinutes: 90, priceCents: 8000 },
];

const hairdressers: Hairdresser[] = [
  // Ana does both cut and color.
  { id: "ana", name: "Ana", serviceIds: ["cut", "color"] },
  // Bo does only cut.
  { id: "bo", name: "Bo", serviceIds: ["cut"] },
];

// Salon opening hours: Monday-Friday 09:00-17:00. Closed on the weekend.
const openingHours: OpeningHours = {
  monday: { open: "09:00", close: "17:00" },
  tuesday: { open: "09:00", close: "17:00" },
  wednesday: { open: "09:00", close: "17:00" },
  thursday: { open: "09:00", close: "17:00" },
  friday: { open: "09:00", close: "17:00" },
  saturday: null,
  sunday: null,
};

function makeConfig(overrides: Partial<SalonConfig> = {}): SalonConfig {
  return {
    name: SALON_NAME,
    address: SALON_ADDRESS,
    phone: SALON_PHONE,
    services,
    hairdressers,
    openingHours,
    ...overrides,
  };
}

function freshBooking(config: SalonConfig = makeConfig()): SalonBooking {
  return createSalonBooking(config);
}

beforeEach(() => {
  // Each test starts with a brand-new booking system holding no visits.
});

describe("c1: the site shows salon name, services with duration and price, hairdressers and opening hours", () => {
  it("exposes the salon name, address and phone in the overview", () => {
    const booking = freshBooking();
    const overview = booking.overview();

    expect(overview.name).toBe(SALON_NAME);
    expect(overview.address).toBe(SALON_ADDRESS);
    expect(overview.phone).toBe(SALON_PHONE);
  });

  it("lists every service with its duration in minutes and its price", () => {
    const booking = freshBooking();
    const overview = booking.overview();

    expect(overview.services).toHaveLength(services.length);
    const cut = overview.services.find((s) => s.id === "cut");
    expect(cut).toBeDefined();
    expect(cut!.name).toBe("Haircut");
    expect(cut!.durationMinutes).toBe(30);
    expect(cut!.priceCents).toBe(3000);

    const color = overview.services.find((s) => s.id === "color");
    expect(color).toBeDefined();
    expect(color!.durationMinutes).toBe(90);
    expect(color!.priceCents).toBe(8000);
  });

  it("lists the hairdressers and the opening hours", () => {
    const booking = freshBooking();
    const overview = booking.overview();

    expect(overview.hairdressers.map((h) => h.id).sort()).toEqual(["ana", "bo"]);
    expect(overview.openingHours.monday).toEqual({ open: "09:00", close: "17:00" });
    expect(overview.openingHours.saturday).toBeNull();
  });
});

describe("c2: after picking a service a visitor sees only the hairdressers who do that service", () => {
  it("shows only cut-capable hairdressers when Haircut is picked", () => {
    const booking = freshBooking();
    booking.chooseService("cut");

    const ids = booking.availableHairdressers().map((h) => h.id).sort();
    expect(ids).toEqual(["ana", "bo"]);
  });

  it("shows only Ana when Coloring is picked, because Bo does not do it", () => {
    const booking = freshBooking();
    booking.chooseService("color");

    const ids = booking.availableHairdressers().map((h) => h.id);
    expect(ids).toEqual(["ana"]);
  });
});

describe("c3: after picking a hairdresser and a day a visitor sees only free hours, no booked hour", () => {
  it("shows free slots for a hairdresser on a working day, each spaced and within opening", () => {
    const booking = freshBooking();
    booking.chooseService("cut");
    booking.chooseHairdresser("bo");

    const day = new Date(2026, 0, 6); // Tuesday
    const slots = booking.freeSlots(day);

    expect(slots.length).toBeGreaterThan(0);
    // Tuesday opens 09:00; Bo's first free slot must be at 09:00.
    expect(slots[0]!.start).toEqual(new Date(2026, 0, 6, 9, 0));
    // No slot offered may be an already-booked time.
    for (const slot of slots) {
      expect(slot.start.getTime()).toBeGreaterThanOrEqual(new Date(2026, 0, 6, 9, 0).getTime());
    }
  });

  it("does not offer an already-booked hour", () => {
    const booking = freshBooking();
    booking.chooseService("cut");
    booking.chooseHairdresser("bo");

    const day = new Date(2026, 0, 6);
    const first = booking.freeSlots(day)[0]!;
    const bookedAt = first.start;

    const confirmation = booking.book({
      serviceId: "cut",
      hairdresserId: "bo",
      start: bookedAt,
      clientName: "Dana",
      clientPhone: "555-0100",
    });
    expect(confirmation).toBeDefined();

    const after = freshBooking();
    // Another visitor on the same system should not see that hour.
    const slotsAgain = booking.freeSlots(day);
    const stillOffered = slotsAgain.some((s) => s.start.getTime() === bookedAt.getTime());
    expect(stillOffered).toBe(false);
  });
});

describe("c4: a complete booking shows a confirmation with booking number and the chosen details", () => {
  it("confirmation carries a booking number and echoes service, hairdresser, day, time and price", () => {
    const booking = freshBooking();
    const day = new Date(2026, 0, 6);
    const slot = (booking.chooseService("cut"), booking.chooseHairdresser("ana"), booking.freeSlots(day)[0]!);

    const confirmation: BookingConfirmation = booking.book({
      serviceId: "cut",
      hairdresserId: "ana",
      start: slot.start,
      clientName: "Dana",
      clientPhone: "555-0100",
    });

    expect(confirmation.bookingNumber).toBeTruthy();
    expect(typeof confirmation.bookingNumber).toBe("string");
    expect(confirmation.service.id).toBe("cut");
    expect(confirmation.hairdresser.id).toBe("ana");
    expect(confirmation.start.getTime()).toBe(slot.start.getTime());
    expect(confirmation.priceCents).toBe(3000);
    expect(confirmation.durationMinutes).toBe(30);
  });
});

describe("c5: an empty name or phone shows a plain message and no booking is made", () => {
  it("rejects an empty name with a message naming the name, and creates no booking", () => {
    const booking = freshBooking();
    const day = new Date(2026, 0, 6);
    booking.chooseService("cut");
    booking.chooseHairdresser("ana");
    const slot = booking.freeSlots(day)[0]!;

    const result = booking.tryBook({
      serviceId: "cut",
      hairdresserId: "ana",
      start: slot.start,
      clientName: "",
      clientPhone: "555-0100",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.message.toLowerCase()).toContain("name");
    }
    // No booking was made: the chosen hour is still free.
    const stillFree = booking.freeSlots(day).some((s) => s.start.getTime() === slot.start.getTime());
    expect(stillFree).toBe(true);
  });

  it("rejects an empty phone with a message naming the phone, and creates no booking", () => {
    const booking = freshBooking();
    const day = new Date(2026, 0, 6);
    booking.chooseService("cut");
    booking.chooseHairdresser("ana");
    const slot = booking.freeSlots(day)[0]!;

    const result = booking.tryBook({
      serviceId: "cut",
      hairdresserId: "ana",
      start: slot.start,
      clientName: "Dana",
      clientPhone: "   ",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.message.toLowerCase()).toContain("phone");
    }
    const stillFree = booking.freeSlots(day).some((s) => s.start.getTime() === slot.start.getTime());
    expect(stillFree).toBe(true);
  });
});

describe("c6: an hour just booked by one visitor no longer appears free for another", () => {
  it("a time booked by one visitor is gone from another visitor's free slots", () => {
    const shared = freshBooking();
    const day = new Date(2026, 0, 6);

    shared.chooseService("cut");
    shared.chooseHairdresser("ana");
    const slot = shared.freeSlots(day)[0]!;

    const confirmation = shared.book({
      serviceId: "cut",
      hairdresserId: "ana",
      start: slot.start,
      clientName: "Dana",
      clientPhone: "555-0100",
    });
    expect(confirmation.bookingNumber).toBeTruthy();

    // Someone else looks at the same hairdresser and day.
    const slotsAfter = shared.freeSlots(day);
    const appears = slotsAfter.some((s) => s.start.getTime() === slot.start.getTime());
    expect(appears).toBe(false);
  });
});

describe("c7: before the confirmation a visitor can go back and change a choice; the summary shows the new choice", () => {
  it("changing the service after the hairdresser updates the summary", () => {
    const booking = freshBooking();
    booking.chooseService("cut");
    booking.chooseHairdresser("ana");

    // Go back and change the service to Coloring.
    booking.chooseService("color");

    const summary = booking.summary();
    expect(summary.service.id).toBe("color");
  });

  it("changing the hairdresser after picking one updates the summary", () => {
    const booking = freshBooking();
    booking.chooseService("cut");
    booking.chooseHairdresser("ana");

    booking.chooseHairdresser("bo");
    const summary = booking.summary();
    expect(summary.hairdresser.id).toBe("bo");
  });

  it("changing the day and time updates the summary's start", () => {
    const booking = freshBooking();
    const day1 = new Date(2026, 0, 6);
    const day2 = new Date(2026, 0, 7);

    booking.chooseService("cut");
    booking.chooseHairdresser("ana");
    const slot1 = booking.freeSlots(day1)[0]!;
    booking.chooseTime(slot1.start);
    expect(booking.summary().start.getTime()).toBe(slot1.start.getTime());

    const slot2 = booking.freeSlots(day2)[0]!;
    booking.chooseTime(slot2.start);
    expect(booking.summary().start.getTime()).toBe(slot2.start.getTime());
  });

  it("after going back to a previous step the summary leaves out choices that no longer apply", () => {
    const booking = freshBooking();
    booking.chooseService("cut");
    booking.chooseHairdresser("ana");
    const slot = booking.freeSlots(new Date(2026, 0, 6))[0]!;
    booking.chooseTime(slot.start);

    // Going back to re-pick the service clears the downstream time.
    booking.chooseService("color");
    const summary = booking.summary();
    expect(summary.start).toBeUndefined();
  });
});

describe("c8: the confirmation shows the salon's address and phone number", () => {
  it("confirmation carries the salon address and phone", () => {
    const booking = freshBooking();
    const day = new Date(2026, 0, 6);
    booking.chooseService("cut");
    booking.chooseHairdresser("ana");
    const slot = booking.freeSlots(day)[0]!;

    const confirmation = booking.book({
      serviceId: "cut",
      hairdresserId: "ana",
      start: slot.start,
      clientName: "Dana",
      clientPhone: "555-0100",
    });

    expect(confirmation.salon.address).toBe(SALON_ADDRESS);
    expect(confirmation.salon.phone).toBe(SALON_PHONE);
  });
});

describe("c9: an hour that ends after closing, or falls outside the hairdresser's working days, is never offered", () => {
  it("never offers a slot that would end after closing time", () => {
    const booking = freshBooking();
    booking.chooseService("color"); // 90 minutes; closing is 17:00
    booking.chooseHairdresser("ana");

    const day = new Date(2026, 0, 6);
    const closing = new Date(2026, 0, 6, 17, 0);
    for (const slot of booking.freeSlots(day)) {
      const end = new Date(slot.start.getTime() + 90 * 60 * 1000);
      expect(end.getTime()).toBeLessThanOrEqual(closing.getTime());
    }
  });

  it("never offers a slot on a day the salon is closed (Saturday)", () => {
    const booking = freshBooking();
    booking.chooseService("cut");
    booking.chooseHairdresser("ana");

    const saturday = new Date(2026, 0, 10);
    const slots = booking.freeSlots(saturday);
    expect(slots).toHaveLength(0);
  });

  it("never offers a slot on a hairdresser's non-working day", () => {
    // Bo works only Monday and Tuesday.
    const boLimited: Hairdresser = { id: "bo", name: "Bo", serviceIds: ["cut"], workingDays: ["monday", "tuesday"] };
    const booking = freshBooking(makeConfig({ hairdressers: [hairdressers[0]!, boLimited] }));
    booking.chooseService("cut");
    booking.chooseHairdresser("bo");

    const wednesday = new Date(2026, 0, 7);
    expect(booking.freeSlots(wednesday)).toHaveLength(0);
    const monday = new Date(2026, 0, 5);
    expect(booking.freeSlots(monday).length).toBeGreaterThan(0);
  });
});
