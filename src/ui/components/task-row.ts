import type { Task } from "../../domain/entities";
import { formatTaskDateTime } from "../../domain/date-time";

export class TaskRow extends HTMLElement {
  task: Task | null = null;

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    if (!this.task) return;
    const completedClass = this.task.status === "completed" ? " completed" : "";
    const dueLabel = formatTaskDateTime(this.task.due);
    const reminderLabel = formatTaskDateTime(this.task.reminderAt);
    this.className = `task-row${completedClass}`;
    this.innerHTML = `
      <label class="task-check">
        <input type="checkbox" aria-label="Complete ${escapeHtml(this.task.summary)}" ${this.task.status === "completed" ? "checked" : ""}>
        <span class="checkmark" aria-hidden="true"></span>
      </label>
      <div class="task-copy">
        <span class="task-title">${escapeHtml(this.task.summary)}</span>
        ${this.task.description ? `<span class="task-notes-preview">${escapeHtml(this.task.description)}</span>` : ""}
        ${
          dueLabel || reminderLabel
            ? `<span class="task-meta">${dueLabel ? `Due ${escapeHtml(dueLabel)}` : ""}${
                dueLabel && reminderLabel ? " · " : ""
              }${reminderLabel ? `Reminder ${escapeHtml(reminderLabel)}` : ""}</span>`
            : ""
        }
      </div>
      ${this.task.syncState !== "synced" ? `<span class="sync-badge">${this.task.syncState}</span>` : ""}
    `;
    this.querySelector("input")?.addEventListener("change", (event) => {
      this.dispatchEvent(
        new CustomEvent("task-toggle", {
          bubbles: true,
          detail: { uid: this.task?.uid, completed: (event.target as HTMLInputElement).checked }
        })
      );
    });
  }
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] ?? character);
}

customElements.define("task-row", TaskRow);
