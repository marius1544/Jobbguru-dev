import { navigateTo } from "../app.mjs";
import { BOOKING_BEFORE_CODE_STORAGE_KEY, formatTimeslot, timeFormatter, monthFormatter, waitForTurnstile, setupPrivacyNotice, formatNorwegianPhoneNumber, OSLO_TIMEZONE } from "./booking-utils.mjs";
import loadView from "../viewmap/loadView.mjs";
import viewMap from "../viewmap/viewMap.mjs";

const AVAILABILITY_ENDPOINT = "https://ylf3zd1kjd.execute-api.eu-north-1.amazonaws.com/live";
const Create_userAPI = "https://v1h0sxx5j2.execute-api.eu-north-1.amazonaws.com/live/create-user";

export class CalendarViewClass extends HTMLElement {
  constructor() {
    super();
    this.currentDate = new Date();
    this.selectedDateKey = null;
    this.selectedTimeSlot = null;
    this.turnstileWidgetId = null;
    this.turnstileReadyPromise = null;
  }

  async connectedCallback() {
    const html = await loadView(viewMap.CalendarView);
    this.innerHTML = html;

    setupPrivacyNotice();

    const prevMonthBtn = this.querySelector("#prevMonth");
    const nextMonthBtn = this.querySelector("#nextMonth");
    const loader = this.querySelector("#loader");
    const confirmBtn = this.querySelector("#confirmBtn");
    const firstnameInput = this.querySelector("#fornavn");
    const lastnameInput = this.querySelector("#etternavn");
    const phoneInput = this.querySelector("#phone");
    const cancelBookingBtn = this.querySelector("#cancelBooking");
    const menuToggle = this.querySelector(".menu-toggle");
    const navLinks = this.querySelector(".nav-links");

    if (menuToggle && navLinks) {
      const setMenuOpen = (isOpen) => {
        menuToggle.setAttribute("aria-expanded", String(isOpen));
        menuToggle.setAttribute("aria-label", isOpen ? "Lukk meny" : "Åpne meny");
        navLinks.classList.toggle("is-open", isOpen);
      };

      menuToggle.addEventListener("click", () => {
        const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
        setMenuOpen(!isOpen);
      });

      navLinks.addEventListener("click", (event) => {
        if (event.target.closest("a")) {
          setMenuOpen(false);
        }
      });
    }

    this.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener("click", (event) => {
        const target = document.querySelector(link.getAttribute("href"));

        if (!target) {
          return;
        }

        event.preventDefault();
        target.scrollIntoView({
          behavior: "smooth",
          block: "start"
        });
      });
    });

    cancelBookingBtn.addEventListener("click", () => {
      navigateTo("CancelBooking", true);
    });

    prevMonthBtn.addEventListener("click", async () => {
      this.currentDate.setMonth(this.currentDate.getMonth() - 1);
      await this.renderCalendar();
    });

    nextMonthBtn.addEventListener("click", async () => {
      this.currentDate.setMonth(this.currentDate.getMonth() + 1);
      await this.renderCalendar();
    });

    this.turnstileReadyPromise = this.initializeTurnstile();

    confirmBtn.addEventListener("click", async (event) => {
      event.preventDefault();

      const firstname = firstnameInput.value.trim();
      const lastname = lastnameInput.value.trim();
      const phone = formatNorwegianPhoneNumber(phoneInput.value);
      const timeslot = this.selectedTimeSlot;
      const timeslotLabel = formatTimeslot(timeslot, "", "Ikke valgt");
      const apiTimeslot = this.formatTimeslotForApi(timeslot);

      try {
        if (!firstname || !lastname || !phoneInput.value.trim() || !phone) {
          alert("Skriv inn opplysninger om deg selv");
          return;
        }

        if (!timeslot || !apiTimeslot) {
          alert("Velg et tidspunkt for du bekrefter booking.");
          return;
        }

        const turnstileToken = await this.getTurnstileToken();

        if (!turnstileToken) {
          alert("Bekreft at du ikke er en robot. Hvis boksen ikke vises, vent et lite sekund og prøv igjen.");
          return;
        }

        loader.style.display = "flex";

        sessionStorage.setItem(
          BOOKING_BEFORE_CODE_STORAGE_KEY,
          JSON.stringify({
            firstname,
            lastname,
            phone,
            timeslot,
            timeslotLabel
          })
        );

        const response = await fetch(Create_userAPI, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            firstname,
            lastname,
            phone,
            turnstileToken,
            timeslot: apiTimeslot
          })
        });

        if (response.ok) {
          navigateTo("VerifyToken", true);
          return;
        }

        const data = await response.json();
        alert(data.error);
      } catch (error) {
        alert(error.message);
      } finally {
        loader.style.display = "none";
      }
    });

    this.renderCalendar();
  }

  async initializeTurnstile() {
    const turnstileElement = this.querySelector(".cf-turnstile");

    if (!turnstileElement) {
      return null;
    }

    const turnstileApi = await waitForTurnstile();

    if (!turnstileApi) {
      return null;
    }

    if (turnstileElement.dataset.rendered === "true") {
      return this.turnstileWidgetId;
    }

    this.turnstileWidgetId = turnstileApi.render(turnstileElement);
    turnstileElement.dataset.rendered = "true";
    return this.turnstileWidgetId;
  }

  async getTurnstileToken() {
    if (this.turnstileReadyPromise) {
      await this.turnstileReadyPromise;
    }

    if (!window.turnstile || !window.turnstile.getResponse) {
      return "";
    }

    if (this.turnstileWidgetId !== null) {
      return window.turnstile.getResponse(this.turnstileWidgetId);
    }

    return window.turnstile.getResponse();
  }

  formatTimeslotForApi(timeslot) {
    const parsedTimeslot = new Date(timeslot);

    if (Number.isNaN(parsedTimeslot.getTime())) {
      return "";
    }

    return parsedTimeslot.toISOString().slice(0, 19).replace("T", " ");
  }

  getMonthKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    return `${year}-${month}`;
  }

  getDateKeyFromParts(year, monthIndex, day) {
    return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  sortSlotsByStartTime(slots) {
  const copiedSlots = slots.slice();

  copiedSlots.sort((firstSlot, secondSlot) => {
    const firstTime = new Date(firstSlot.start_time).getTime();
    const secondTime = new Date(secondSlot.start_time).getTime();

    return firstTime - secondTime;
  });

  return copiedSlots;
}

 groupSlotsByDate(slots) {
  const groupedSlots = {};

  const formatter = new Intl.DateTimeFormat("no-NO", {
    timeZone: OSLO_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  });

  for (const slot of slots) {
    const formatted = formatter.format(new Date(slot.start_time));

    const [day, month, year] = formatted.split(".");
    const dateKey = `${year}-${month}-${day}`;

    if (!groupedSlots[dateKey]) {
      groupedSlots[dateKey] = [];
    }

    groupedSlots[dateKey].push(slot);
  }

  return groupedSlots;
}

  async loadAvailabilityForMonth(date) {
    const monthKey = this.getMonthKey(date);
    const response = await fetch(`${AVAILABILITY_ENDPOINT}?time=${monthKey}`);

    if (!response.ok) {
      throw new Error(`Kunne ikke hente tilgjengelighet for ${monthKey}`);
    }

    const data = await response.json();
    return Array.isArray(data.rows) ? data.rows : [];
  }

  updateSelectedDateButton() {
    const dayButtons = this.querySelectorAll("#calendarDays .day:not(.empty)");

    for (let i = 0; i < dayButtons.length; i += 1) {
      const button = dayButtons[i];

      if (button.dataset.dateKey === this.selectedDateKey) {
        button.classList.add("selected");
      } else {
        button.classList.remove("selected");
      }
    }
  }

  renderTimeSlots(dateKey, slots) {
    const timeHeading = this.querySelector("#timeHeading");
    const timeSlotsContainer = this.querySelector("#timeSlots");
    const sortedSlots = this.sortSlotsByStartTime(slots);

    timeSlotsContainer.innerHTML = "";

    if (!sortedSlots.length) {
      timeHeading.textContent = `Ingen ledige tider for ${dateKey}.`;
      return;
    }

    timeHeading.textContent = `Ledige tider for ${dateKey}`;

    sortedSlots.forEach((slot) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "time-slot";
      button.textContent = timeFormatter.format(new Date(slot.start_time));
      button.classList.toggle("selected", this.selectedTimeSlot === slot.start_time);
      button.addEventListener("click", () => {
        this.selectedTimeSlot = slot.start_time;
        this.renderTimeSlots(dateKey, sortedSlots);
      });

      timeSlotsContainer.appendChild(button);
    });
  }

  async getMonthSlots(date) {
    try {
      return await this.loadAvailabilityForMonth(date);
    } catch (error) {
      console.error(error);
      return [];
    }
  }

  async renderCalendar() {
    const monthLabel = this.querySelector("#monthLabel");
    const calendarDays = this.querySelector("#calendarDays");
    const timeHeading = this.querySelector("#timeHeading");
    const timeSlotsContainer = this.querySelector("#timeSlots");
    const currentDate = this.currentDate;

    calendarDays.innerHTML = "";
    monthLabel.textContent = monthFormatter.format(currentDate);

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

     let startDay = firstDay.getDay();

      if (startDay === 0) {
          startDay = 6;
      } else {
          startDay = startDay - 1;
      }

    for (let index = 0; index < startDay; index += 1) {
      const emptyCell = document.createElement("div");
      emptyCell.className = "day empty";
      calendarDays.appendChild(emptyCell);
    }

    const monthSlots = await this.getMonthSlots(currentDate);
    const slotsByDate = this.groupSlotsByDate(monthSlots);

    for (let day = 1; day <= lastDay.getDate(); day += 1) {
      const dateKey = this.getDateKeyFromParts(year, month, day);
      const daySlots = slotsByDate[dateKey] || [];

      const button = document.createElement("button");
      button.type = "button";
      button.className = "day";
      button.textContent = day;
      button.dataset.dateKey = dateKey;
      button.disabled = daySlots.length === 0;
      button.classList.toggle("day-unavailable", daySlots.length === 0);
      button.classList.toggle("selected", this.selectedDateKey === dateKey);
      button.addEventListener("click", () => {
        this.selectedDateKey = dateKey;
        this.selectedTimeSlot = null;
        this.updateSelectedDateButton();
        this.renderTimeSlots(dateKey, daySlots);
      });

      calendarDays.appendChild(button);
    }

    if (this.selectedDateKey && this.selectedDateKey.startsWith(this.getMonthKey(currentDate))) {
        const selectedDaySlots = slotsByDate[this.selectedDateKey] || [];
      this.renderTimeSlots(this.selectedDateKey, selectedDaySlots);
      return;
    }

    this.selectedDateKey = null;
    this.selectedTimeSlot = null;
    timeHeading.textContent = "Ingen dato valgt enda.";
    timeSlotsContainer.innerHTML = "";
  }
}
