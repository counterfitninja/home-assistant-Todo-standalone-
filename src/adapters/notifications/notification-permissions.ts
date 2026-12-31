export type NotificationCapability = NotificationPermission | "unsupported";

export function supportsNotifications(): boolean {
  return typeof Notification !== "undefined" && "Notification" in globalThis;
}

export function currentPermission(): NotificationCapability {
  return supportsNotifications() ? Notification.permission : "unsupported";
}

export function permissionLabel(permission: NotificationCapability): string {
  switch (permission) {
    case "granted":
      return "Notifications are enabled";
    case "denied":
      return "Notifications are disabled";
    case "unsupported":
      return "Notifications are unavailable";
    default:
      return "Notifications are not configured";
  }
}

export async function requestNotificationPermission(): Promise<NotificationCapability> {
  if (!supportsNotifications()) return "unsupported";
  return Notification.requestPermission();
}
