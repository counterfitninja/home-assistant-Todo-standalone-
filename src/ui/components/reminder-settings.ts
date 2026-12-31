import { permissionLabel, type NotificationCapability } from "../../adapters/notifications/notification-permissions";

export class ReminderSettings extends HTMLElement {
  permission: NotificationCapability = "default";

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    this.innerHTML = `
      <section class="reminder-settings" aria-labelledby="reminder-heading">
        <div>
          <h2 id="reminder-heading">Reminders</h2>
          <p class="reminder-status">${permissionLabel(this.permission)}</p>
        </div>
        <button type="button" class="secondary-button" aria-label="Enable reminders">Enable reminders</button>
      </section>
    `;
    this.querySelector("button")?.addEventListener("click", () => {
      this.dispatchEvent(new CustomEvent("enable-reminders", { bubbles: true }));
    });
  }
}

customElements.define("reminder-settings", ReminderSettings);
