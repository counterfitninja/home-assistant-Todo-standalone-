import type { Task } from "../../domain/entities";
import type { TaskRow } from "./task-row";

export class TaskListView extends HTMLElement {
  tasks: Task[] = [];
  emptyMessage = "No tasks yet. Add one to get started.";

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    this.innerHTML = "";
    if (!this.tasks.length) {
      this.innerHTML = `<p class="empty-state">${this.emptyMessage}</p>`;
      return;
    }
    for (const task of this.tasks) {
      const row = document.createElement("task-row") as TaskRow;
      row.task = task;
      row.render();
      this.append(row);
    }
  }
}

customElements.define("task-list", TaskListView);
