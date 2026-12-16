// Tests for the salon's small data file kept inside the site.
// The plan says: five salon services with their length and price, and three
// hairdressers, kept in one small data file inside the website.
// Criterion c1: a client sees a list of five services with their names,
// lengths, and prices.
import { describe, it, expect } from 'vitest';
import { services, hairdressers } from '../src/data.js';

describe('salon data', () => {
  // c1: exactly five services are available.
  it('c1: has exactly five services', () => {
    expect(Array.isArray(services)).toBe(true);
    expect(services).toHaveLength(5);
  });

  // c1: every service shows a name, a length and a price.
  it('c1: every service has a name, a length and a price', () => {
    for (const service of services) {
      expect(typeof service.name).toBe('string');
      expect(service.name.trim().length).toBeGreaterThan(0);
      expect(Number.isInteger(service.lengthMinutes)).toBe(true);
      expect(service.lengthMinutes).toBeGreaterThan(0);
      expect(typeof service.price).toBe('number');
      expect(Number.isFinite(service.price)).toBe(true);
      expect(service.price).toBeGreaterThan(0);
    }
  });

  // c1: the service names differ, so the client sees five distinct services.
  it('c1: the five services have different names', () => {
    const names = services.map((service) => String(service.name).trim().toLowerCase());
    expect(new Set(names).size).toBe(5);
  });

  // c2: after picking a service, the client sees a list of three hairdressers.
  it('c2: has exactly three hairdressers, each with a name', () => {
    expect(Array.isArray(hairdressers)).toBe(true);
    expect(hairdressers).toHaveLength(3);
    const names = hairdressers.map((hairdresser) => hairdresser.name.trim().toLowerCase());
    for (const name of names) {
      expect(name.length).toBeGreaterThan(0);
    }
    expect(new Set(names).size).toBe(3);
  });
});