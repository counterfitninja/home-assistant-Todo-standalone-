import { createDemoClient } from "../adapters/demo/demo-client";
import { IndexedDbTaskStore } from "../adapters/storage/indexed-db";
import { registerServiceWorker } from "../adapters/storage/cache-assets";
import { BrowserNotificationAdapter } from "../adapters/notifications/notification-adapter";
import { ReminderService } from "../application/reminder-service";
import { HomeAssistantTodoClient } from "../adapters/home-assistant/todo-client";
import { loadRuntimeConfig } from "../config/runtime-config";
import { TaskService } from "../application/task-service";
import "./../ui/components/app-shell";
import "../ui/components/health-page";
import "../ui/styles/app.css";
import "../ui/styles/accessibility.css";
import "../ui/styles/reminders.css";
import "../ui/styles/sync-status.css";

export async function bootstrap(root: HTMLElement | null): Promise<void> {
  if (!root) {
    return;
  }
  root.innerHTML = "<todo-app></todo-app>";
  const config = import.meta.env.VITE_HOME_ASSISTANT_ORIGIN ? loadRuntimeConfig() : null;
  const remote = config ? new HomeAssistantTodoClient(config) : createDemoClient();
  const service = new TaskService(remote, new IndexedDbTaskStore());
  const reminderService = new ReminderService(new BrowserNotificationAdapter());
  const app = root.querySelector("todo-app") as HTMLElement & {
    service?: TaskService;
    config?: typeof config;
    usesHomeAssistant?: boolean;
    notificationState: NotificationPermission | "unsupported";
    render: () => void;
  };
  app.service = service;
  app.config = config;
  app.usesHomeAssistant = Boolean(config);
  service.addEventListener("change", () => {
    app.render();
    void reminderService.sync(service.state.tasks);
  });
  app.addEventListener("enable-reminders", async () => {
    const permission = await reminderService.enable();
    app.notificationState = permission;
    app.render();
  });
  await registerServiceWorker();
  await service.initialize();
  app.render();
}
