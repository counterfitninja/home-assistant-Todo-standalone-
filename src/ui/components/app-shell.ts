import type { TaskService } from "../../application/task-service";
import "./task-list";
import type { TaskListView } from "./task-list";
import "./task-row";
import "./task-editor";
import "./reminder-settings";
import "./sync-status";
import "./conflict-dialog";
import type { HostConfiguration } from "../../domain/entities";
import type { HealthPage } from "./health-page";

export class AppShell extends HTMLElement {
  service: TaskService | null = null;
  config: HostConfiguration | null = null;
  usesHomeAssistant = false;
  notificationState: NotificationPermission | "unsupported" = "default";
  private hideCompleted = readHideCompletedPreference();

  connectedCallback(): void {
    window.addEventListener("hashchange", this.handleHashChange);
    this.render();
  }

  disconnectedCallback(): void {
    window.removeEventListener("hashchange", this.handleHashChange);
  }

  private handleHashChange = (): void => {
    this.render();
  };

  render(): void {
    if (!this.service) return;
    if (window.location.pathname === "/health" || window.location.hash === "#health") {
      this.innerHTML = "<health-page></health-page>";
      const health = this.querySelector("health-page") as HealthPage | null;
      if (health) {
        health.service = this.service;
        health.config = this.config;
        health.usesHomeAssistant = this.usesHomeAssistant;
        health.render();
      }
      return;
    }
    const state = this.service.state;
    const list = state.lists.find((item) => item.entityId === state.selectedListId);
    const visibleTasks = this.hideCompleted ? state.tasks.filter((task) => task.status !== "completed") : state.tasks;
    this.innerHTML = `
      <div class="app-layout">
        <aside class="sidebar">
          <div class="brand"><span class="brand-mark">✓</span><span>Todo</span></div>
          <nav aria-label="Main navigation">
            <button class="nav-item active" type="button">Tasks</button>
            <a class="nav-item" href="#health">Connection health</a>
          </nav>
          <p class="sidebar-note">${state.online ? "Online" : "Offline"} · ${state.tasks.length} tasks</p>
        </aside>
        <main class="content">
          <header class="content-header">
            <div>
              <p class="eyebrow">Home Assistant Todo</p>
              <h1>${escapeHtml(list?.name ?? "My Day")}</h1>
            </div>
            <span class="connection-status ${state.online ? "online" : "offline"}">${state.online ? "Online" : "Offline"}</span>
          </header>
          <sync-status></sync-status>
          <label class="task-filter"><input type="checkbox" ${this.hideCompleted ? "checked" : ""}> Hide completed</label>
          ${state.error ? `<div class="error-banner" role="alert">${escapeHtml(state.error)}</div>` : ""}
          <task-editor></task-editor>
          <reminder-settings></reminder-settings>
          <task-list></task-list>
        </main>
      </div>
    `;
    const listView = this.querySelector("task-list") as TaskListView | null;
    if (listView) {
      listView.tasks = visibleTasks;
      listView.emptyMessage = this.hideCompleted && state.tasks.length
        ? "No active tasks. Turn off Hide completed to see them."
        : "No tasks yet. Add one to get started.";
      listView.render();
    }
    this.querySelector<HTMLInputElement>(".task-filter input")?.addEventListener("change", (event) => {
      this.hideCompleted = (event.target as HTMLInputElement).checked;
      saveHideCompletedPreference(this.hideCompleted);
      this.render();
    });
    const syncStatus = this.querySelector("sync-status") as HTMLElement & { state?: string; render?: () => void } | null;
    if (syncStatus) {
      syncStatus.state = state.tasks.find((task) => task.syncState !== "synced")?.syncState ?? "synced";
      syncStatus.render?.();
    }
    const reminderSettings = this.querySelector("reminder-settings") as HTMLElement & { permission?: NotificationPermission | "unsupported"; render?: () => void } | null;
    if (reminderSettings) {
      reminderSettings.permission = this.notificationState;
      reminderSettings.render?.();
    }
    this.querySelector("task-editor")?.addEventListener("task-add", (event) => {
      const detail = (event as CustomEvent<{
        summary: string;
        due: string | null;
        reminderAt: string | null;
        description: string | null;
      }>).detail;
      void this.service?.add(detail.summary, detail.due, detail.reminderAt, detail.description);
    });
    this.addEventListener("task-toggle", (event) => {
      const detail = (event as CustomEvent<{ uid: string; completed: boolean }>).detail;
      void this.service?.toggle(detail.uid, detail.completed);
    });
  }
}

function readHideCompletedPreference(): boolean {
  try {
    return window.localStorage.getItem("todo-hide-completed") === "true";
  } catch {
    return false;
  }
}

function saveHideCompletedPreference(value: boolean): void {
  try {
    window.localStorage.setItem("todo-hide-completed", String(value));
  } catch {
    // Preferences remain session-only when storage is unavailable.
  }
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] ?? character);
}

customElements.define("todo-app", AppShell);
