import loadView from "../viewmap/loadView.mjs";
import viewMap from "../viewmap/viewMap.mjs";

export class AboutContactClass extends HTMLElement {
  async connectedCallback() {
    const html = await loadView(viewMap.AboutContact);
    this.innerHTML = html;
  }
}
