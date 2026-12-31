import type { NotificationPort } from "../../application/ports";
import { currentPermission, requestNotificationPermission, type NotificationCapability } from "./notification-permissions";

export class BrowserNotificationAdapter implements NotificationPort {
  async requestPermission(): Promise<NotificationCapability> {
    return requestNotificationPermission();
  }

  async notify(title: string, options: NotificationOptions): Promise<void> {
    if (currentPermission() !== "granted") return;
    if ("serviceWorker" in navigator) {
      const registration = await navigator.serviceWorker.ready;
      await registration.showNotification(title, options);
      return;
    }
    new Notification(title, options);
  }
}
