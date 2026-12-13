/** emergency.ts – Numbers, her own contacts and the location SMS for /sos. Nothing here uses the internet. */

/** National helplines of India. States may run more, so her own contacts come first on the screen. */
export const HELPLINES = ["112", "108", "102", "181", "1098", "14416"] as const;
export type Helpline = (typeof HELPLINES)[number];

export const CONTACT_ROLES = ["trusted", "anm", "phc"] as const;
export type ContactRole = (typeof CONTACT_ROLES)[number];
export type Contacts = Partial<Record<ContactRole, string>>;

export const CONTACTS_KEY = "asha.contacts.v1";

/** Digits with an optional leading +, or null when it cannot be a phone number. */
export function cleanPhone(text: string): string | null {
  if (/[^\d\s()+.-]/.test(text)) return null;
  const digits = text.replace(/\D/g, "");
  if (digits.length < 3 || digits.length > 13) return null;
  return (text.trim().startsWith("+") ? "+" : "") + digits;
}

export function getContacts(): Contacts {
  try {
    const raw = JSON.parse(localStorage.getItem(CONTACTS_KEY) ?? "{}") as Record<string, unknown>;
    const out: Contacts = {};
    for (const role of CONTACT_ROLES) {
      const phone = typeof raw?.[role] === "string" ? cleanPhone(raw[role] as string) : null;
      if (phone) out[role] = phone;
    }
    return out;
  } catch {
    return {};
  }
}

/** False when the phone could not keep it. */
export function saveContacts(contacts: Contacts): boolean {
  try {
    localStorage.setItem(CONTACTS_KEY, JSON.stringify(contacts));
    return true;
  } catch {
    return false;
  }
}

export interface Place {
  lat: number;
  lng: number;
  accuracy: number;
}

/** GPS needs no internet, but may need open sky and some seconds. Null when there is no fix. */
export function findPlace(timeoutMs = 12_000): Promise<Place | null> {
  return new Promise((done) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return done(null);
    // The browser's own timeout does not run while its permission question is open
    const timer = setTimeout(() => done(null), timeoutMs + 3000);
    const finish = (p: Place | null) => {
      clearTimeout(timer);
      done(p);
    };
    navigator.geolocation.getCurrentPosition(
      (p) => finish({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }),
      () => finish(null),
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 120_000 }
    );
  });
}

export function sosMessage(opening: string, place: Place | null, noPlace: string): string {
  if (!place) return `${opening} ${noPlace}`;
  const at = `${place.lat.toFixed(5)},${place.lng.toFixed(5)}`;
  return `${opening} https://maps.google.com/?q=${at} (±${Math.round(place.accuracy)} m)`;
}

/** Opens the phone's own SMS app with the text ready. She still presses send. */
export function smsHref(phone: string | undefined, body: string, userAgent = ""): string {
  const join = /iPhone|iPad|iPod/.test(userAgent) ? "&" : "?";
  return `sms:${phone ?? ""}${join}body=${encodeURIComponent(body)}`;
}
