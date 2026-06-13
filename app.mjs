import { CalendarViewClass } from "./public/calendarViewClass.mjs";
import { AboutContactClass } from "./public/AboutContact.mjs";
import { seGjennomClass } from "./public/seGjennomClass.mjs";
import { VerifyTokenClass } from "./public/verifyBooking.mjs";
import { CancelBookingClass } from "./public/cancelBooking.mjs";

const pageContainer = document.getElementById("pageContainer");

customElements.define("calendar-view", CalendarViewClass);
customElements.define("about-contact-view", AboutContactClass);
customElements.define("se-gjennom", seGjennomClass);
customElements.define("verify-token", VerifyTokenClass);
customElements.define("cancel-booking", CancelBookingClass);

const CalendarView = new CalendarViewClass();
const AboutContact = new AboutContactClass();
const seGjennomView = new seGjennomClass();
const VerifyTokenView = new VerifyTokenClass();
const CancelBooking = new CancelBookingClass();

const viewMap = {
  "CalendarView": CalendarView,
  "AboutContact": AboutContact,
  "seGjennom": seGjennomView,
  "VerifyToken": VerifyTokenView,
  "CancelBooking": CancelBooking
};

history.replaceState("CalendarView", "", "");
navigateTo("CalendarView", false);

export function navigateTo(view, push) {
    let nextView = "CalendarView";

    if (viewMap[view]) {
        nextView = view;
    }

    if (push) {
        history.pushState(nextView, "", "");
    }

    pageContainer.innerHTML = "";

    if (nextView === "CalendarView") {
        pageContainer.append(CalendarView);
        pageContainer.append(AboutContact);
        return;
    }

    pageContainer.appendChild(viewMap[nextView]);
}

window.addEventListener("popstate", (event) => {
  navigateTo(event.state || "CalendarView", false);
});
