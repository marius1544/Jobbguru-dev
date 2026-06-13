import { navigateTo } from "../app.mjs";
import { BOOKING_AFTER_CODE_STORAGE_KEY, BOOKING_BEFORE_CODE_STORAGE_KEY, formatTimeslot } from "./booking-utils.mjs";
import loadView from "../viewmap/loadView.mjs";
import viewMap from "../viewmap/viewMap.mjs";

let UserFeedBackAPI = "https://ovgef5uwsa.execute-api.eu-north-1.amazonaws.com/live/";

export class seGjennomClass extends HTMLElement {
  async connectedCallback() {
    const html = await loadView(viewMap.seGjennom);
    this.innerHTML = html;

    const rawVerifiedBooking = sessionStorage.getItem(BOOKING_AFTER_CODE_STORAGE_KEY);
    const rawPendingBooking = sessionStorage.getItem(BOOKING_BEFORE_CODE_STORAGE_KEY);
    let booking = null;

    if (rawVerifiedBooking) {
      booking = JSON.parse(rawVerifiedBooking);
    } else if (rawPendingBooking) {
      booking = JSON.parse(rawPendingBooking);
    }

    const summaryName = this.querySelector("#confirmedName");
    const summaryPhone = this.querySelector("#confirmedPhone");
    const summaryDateTime = this.querySelector("#confirmedDateTime");
    const bookAgainButton = this.querySelector("#bookAgainButton");

    if (!booking) {
      summaryName.textContent = "Ingen bookingdetaljer ble funnet";
      return;
    }

    const firstname = booking.firstname;
    const lastname = booking.lastname;
    const fullName = `${firstname} ${lastname}`.trim();

    summaryName.textContent = fullName;
    summaryPhone.textContent = booking.phone || "Ikke registrert";
    summaryDateTime.textContent = formatTimeslot(booking.timeslot, booking.timeslotLabel);

    bookAgainButton.addEventListener("click", () => {
      navigateTo("CalendarView", true);
    });

    try {
      const requestUrl = new URL(UserFeedBackAPI);
      console.log("Sender telefon:", booking.phone);
      const response = await fetch(requestUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          phone: booking.phone,
          timeslot: booking.timeslot
        })
      });

      if (!response.ok) {
        throw new Error(`Response status: ${response.status}`);
      }
    } catch (error) {
      console.error(error);
      console.log("SMS med oppmøteopplysninger kunne ikke sendes akkurat nå.");
    }
  }
}
