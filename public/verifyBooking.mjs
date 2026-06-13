import { navigateTo } from "../app.mjs";
import { BOOKING_AFTER_CODE_STORAGE_KEY, BOOKING_BEFORE_CODE_STORAGE_KEY, formatTimeslot } from "./booking-utils.mjs";

import loadView from "../viewmap/loadView.mjs";
import viewMap from "../viewmap/viewMap.mjs";

const VERIFY_ENDPOINT = "https://1xov3idk7l.execute-api.eu-north-1.amazonaws.com/default/userVerifyBooking";

export class VerifyTokenClass extends HTMLElement {
  async connectedCallback() {
    const html = await loadView(viewMap.VerifyToken);
    this.innerHTML = html;

    const verifyStatusHTML = this.querySelector("#verifyStatus");

    const loader = this.querySelector("#loader");
    const idToken = this.querySelector("#token");
    const verifyButton = this.querySelector("#verifyButton");
    const summaryName = this.querySelector("#verifySummaryName");
    const summaryPhone = this.querySelector("#verifySummaryPhone");
    const summaryDateTime = this.querySelector("#verifySummaryDateTime");
    let pendingBooking = {};

    try {
      const rawPendingBooking = sessionStorage.getItem(BOOKING_BEFORE_CODE_STORAGE_KEY);

      if (rawPendingBooking) {
        pendingBooking = JSON.parse(rawPendingBooking);
      }
    } catch (error) {
      console.error("Kunne ikke lese lagret booking", error);
    }

    const firstname = pendingBooking.firstname;
    const lastname = pendingBooking.lastname;
    const phone = pendingBooking.phone;
    const timeslot = pendingBooking.timeslot;
    const timeslotLabel = pendingBooking.timeslotLabel;

    summaryName.textContent = `${firstname} ${lastname}`.trim();
    summaryPhone.textContent = phone;
    summaryDateTime.textContent = formatTimeslot(timeslot, timeslotLabel, "Ikke valgt");

    verifyButton.addEventListener("click", async () => {
      try {
        const token = idToken.value.trim();

        if (!token) {
          verifyStatusHTML.innerText = "Skriv inn koden du fikk tilsendt";
          return;
        }

        if (!timeslot) {
          throw new Error("Mangler starttidspunkt for bookingen.");
        }

        const parsedTimeslot = new Date(timeslot);
        const starttime = parsedTimeslot.toISOString().slice(0, 19).replace("T", " ");

        loader.style.display = "flex";
        verifyStatusHTML.innerText = "";

        const requestUrl = new URL(VERIFY_ENDPOINT);
        requestUrl.searchParams.set("token", token);
        requestUrl.searchParams.set("starttime", starttime);

        const response = await fetch(requestUrl, {
          method: "GET"
        });
        const result = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(result.message + "Det ser ut som at denne timen ikke er tilgjengelig lenger");
        }

        sessionStorage.setItem(BOOKING_AFTER_CODE_STORAGE_KEY, JSON.stringify(pendingBooking));
        navigateTo("seGjennom", true);
      } catch (error) {
        console.error(error);
        verifyStatusHTML.innerText = error.message;
      } finally {
        loader.style.display = "none";
      }
    });
  }
}
