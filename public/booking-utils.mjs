export const BOOKING_BEFORE_CODE_STORAGE_KEY = "pendingBookingUser";
export const BOOKING_AFTER_CODE_STORAGE_KEY = "verifiedBookingUser";

export const OSLO_TIMEZONE = "Europe/Oslo";

function parseTimeslot(timeslot) {
  if (!timeslot) {
    return null;
  }

  const normalizedTimeslot = String(timeslot).trim().replace(" ", "T");
  const parsed = new Date(normalizedTimeslot);

  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed;
}

export function formatTimeslot(timeslot, fallbackLabel = "", emptyLabel = "Ikke registrert") {
  if (fallbackLabel) {
    return fallbackLabel;
  }

  if (!timeslot) {
    return emptyLabel;
  }

  const parsed = parseTimeslot(timeslot);

  if (!parsed) {
    return String(timeslot);
  }

  return new Intl.DateTimeFormat("no-NO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: OSLO_TIMEZONE
  }).format(parsed);
}

export const monthFormatter = new Intl.DateTimeFormat("no-NO", {
  month: "long",
  year: "numeric"
});

export const timeFormatter = new Intl.DateTimeFormat("no-NO", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: OSLO_TIMEZONE
});

export async function waitForTurnstile(timeoutMs = 8000, intervalMs = 100) {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    if (window.turnstile && window.turnstile.render) {
      return window.turnstile;
    }

    await new Promise((resolve) => {
      window.setTimeout(resolve, intervalMs);
    });
  }

  return null;
}

export function setupPrivacyNotice() {
  const personVern = document.querySelector("#personVern");

  if (!personVern) {
    return;
  }

  personVern.addEventListener("click", () => {
    if (document.querySelector(".cookie-banner")) {
      return;
    }

    const banner = document.createElement("div");
    banner.className = "cookie-banner";
    banner.innerHTML = `
      <button class="close" type="button" aria-label="Lukk">&times;</button>
      <p>
        Vi behandler personopplysninger i samsvar med gjeldende regelverk. Vi samler kun inn navn og telefonnummer, og opplysningene brukes utelukkende for å levere tjenesten og kommunisere med brukeren. Opplysningene lagres i opptil 30 dager og slettes deretter automatisk. Du har rett til innsyn, retting og sletting av dine opplysninger.
      </p>
    `;

    banner.querySelector(".close").addEventListener("click", (event) => {
      event.stopPropagation();
      banner.remove();
    });

    document.body.appendChild(banner);
  });
}

export const formatNorwegianPhoneNumber = (phone) => {
  const digits = phone.replace(/\D/g, "");

  if (digits.length !== 8) {
    return "";
  }

  return `+47${digits}`;
};
