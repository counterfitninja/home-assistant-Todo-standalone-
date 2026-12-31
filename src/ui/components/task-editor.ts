import { localDateAndTimeToValue, localDateTimeToValue } from "../../domain/date-time";

export class TaskEditor extends HTMLElement {
  connectedCallback(): void {
    this.innerHTML = `
      <form class="task-editor" aria-label="Add a task">
        <div class="task-editor-main">
          <input name="summary" aria-label="New task" placeholder="Add a task" autocomplete="off" required>
          <button type="submit" aria-label="Add task">Add</button>
        </div>
        <details class="task-schedule">
          <summary>Schedule</summary>
          <div class="task-schedule-fields">
            <label>
              Due date
              <input name="dueDate" type="date">
            </label>
            <label>
              Due time
              <input name="dueTime" type="time">
            </label>
            <label>
              Reminder time
              <input name="reminderAt" type="datetime-local">
            </label>
          </div>
        </details>
        <details class="task-notes">
          <summary>Notes</summary>
          <textarea name="description" rows="3" placeholder="Add more details"></textarea>
        </details>
      </form>
    `;
    this.querySelector("form")?.addEventListener("submit", (event) => {
      event.preventDefault();
      const input = this.querySelector<HTMLInputElement>('input[name="summary"]');
      const dueDate = this.querySelector<HTMLInputElement>('input[name="dueDate"]')?.value ?? "";
      const dueTime = this.querySelector<HTMLInputElement>('input[name="dueTime"]')?.value ?? "";
      const reminderInput = this.querySelector<HTMLInputElement>('input[name="reminderAt"]')?.value ?? "";
      const description = this.querySelector<HTMLTextAreaElement>('textarea[name="description"]')?.value.trim() ?? "";
      const summary = input?.value.trim() ?? "";
      if (!summary) return;
      this.dispatchEvent(
        new CustomEvent("task-add", {
          bubbles: true,
          detail: {
            summary,
            due: localDateAndTimeToValue(dueDate, dueTime),
            reminderAt: localDateTimeToValue(reminderInput),
            description: description || null
          }
        })
      );
      if (input) input.value = "";
      const dueDateInput = this.querySelector<HTMLInputElement>('input[name="dueDate"]');
      const dueTimeInput = this.querySelector<HTMLInputElement>('input[name="dueTime"]');
      const reminderInputElement = this.querySelector<HTMLInputElement>('input[name="reminderAt"]');
      if (dueDateInput) dueDateInput.value = "";
      if (dueTimeInput) dueTimeInput.value = "";
      if (reminderInputElement) reminderInputElement.value = "";
      const descriptionInput = this.querySelector<HTMLTextAreaElement>('textarea[name="description"]');
      if (descriptionInput) descriptionInput.value = "";
    });
  }
}

customElements.define("task-editor", TaskEditor);
