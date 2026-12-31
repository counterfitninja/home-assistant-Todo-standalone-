import type { TaskService } from "../../application/task-service";
import "./task-list";
import type { TaskListView } from "./task-list";
import "./task-row";
import "./task-editor";
import "./reminder-settings";
import "./sync-status";
import "./conflict-dialog";

export class AppShell extends HTMLElement {
  service: TaskService | null = null;
  notificationState: NotificationPermission | "unsupported" = "default";

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    if (!this.service) return;
    const state = this.service.state;
    const list = state.lists.find((item) => item.entityId === state.selectedListId);
    this.innerHTML = `
      <div class="app-layout">
        <aside class="sidebar">
          <div class="brand"><span class="brand-mark">✓</span><span>Todo</span></div>
          <nav aria-label="Main navigation">
            <button class="nav-item active" type="button">Tasks</button>
            <button class="nav-item" type="button" disabled>Planned</button>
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
          ${state.error ? `<div class="error-banner" role="alert">${escapeHtml(state.error)}</div>` : ""}
          <task-editor></task-editor>
          <reminder-settings></reminder-settings>
          <task-list></task-list>
        </main>
      </div>
    `;
    const listView = this.querySelector("task-list") as TaskListView | null;
    if (listView) {
      listView.tasks = state.tasks;
      listView.render();
    }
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
      const detail = (event as CustomEvent<{ summary: string; due: string | null; reminderAt: string | null }>).detail;
      void this.service?.add(detail.summary, detail.due, detail.reminderAt);
    });
    this.addEventListener("task-toggle", (event) => {
      const detail = (event as CustomEvent<{ uid: string; completed: boolean }>).detail;
      void this.service?.toggle(detail.uid, detail.completed);
    });
  }
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] ?? character);
}

customElements.define("todo-app", AppShell);
