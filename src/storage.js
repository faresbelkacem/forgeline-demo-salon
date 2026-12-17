const STORAGE_KEY = 'salon-appointments-v1';
const CONFIRMATION_KEY = 'salon-confirmation-v1';

function getStorage() {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export function isStorageAvailable() {
  return getStorage() !== null;
}

export function loadAppointments() {
  const storage = getStorage();
  if (!storage) return [];
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAppointments(appointments) {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(appointments));
  } catch {
    // Storage can be full or unavailable; the site still works for this visit.
  }
}

export function loadConfirmationId() {
  const storage = getStorage();
  if (!storage) return null;
  try {
    return storage.getItem(CONFIRMATION_KEY);
  } catch {
    return null;
  }
}

export function saveConfirmationId(id) {
  const storage = getStorage();
  if (!storage) return;
  try {
    if (id) storage.setItem(CONFIRMATION_KEY, id);
    else storage.removeItem(CONFIRMATION_KEY);
  } catch {
    // Storage can be full or unavailable; the site still works for this visit.
  }
}
