import loadView from "../viewmap/loadView.mjs";
import viewMap from "../viewmap/viewMap.mjs";

export class CancelBookingClass extends HTMLElement {
   async connectedCallback() {
    const html = await loadView(viewMap.cancelBooking);
    this.innerHTML = html;

 const userCancelBookingAPI = "https://1xov3idk7l.execute-api.eu-north-1.amazonaws.com/default/userCancelBooking";

  const btn = this.querySelector("#cancelButton");
  const status = this.querySelector("#cancelStatus");
  const loader = this.querySelector("#loader");
  const tokenInput = this.querySelector("#cancelToken");
  const params = new URLSearchParams(window.location.search);
  const tokenParam = params.get("token");

  if (tokenParam) {
    tokenInput.value = tokenParam.trim();
  }

  async function cancelBooking() {
    try {
      const token = tokenInput.value.trim();

      if (!token) {
        throw new Error("Skriv inn tokenet du fikk tilsendt.");
      }

      btn.disabled = true;
      btn.textContent = "Avbestiller...";
      loader.classList.remove("hidden");
      status.textContent = "";

      const res = await fetch(`${userCancelBookingAPI}?token=${encodeURIComponent(token)}`, {
        method: "PATCH",
      });

      const data = await res.json();
      status.textContent = data.message;
    } catch (err) {
      status.textContent = err.message;
    } finally {
      btn.disabled = false;
      btn.textContent = "Avbestill timen";
      loader.classList.add("hidden");
    }
  }

  btn.addEventListener("click", cancelBooking);
  }
}
