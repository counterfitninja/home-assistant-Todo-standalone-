export class ConflictDialog extends HTMLElement {
  connectedCallback(): void {
    this.innerHTML = `
      <dialog aria-labelledby="conflict-title">
        <h2 id="conflict-title">Task changed elsewhere</h2>
        <p>Choose which version to keep.</p>
        <div class="dialog-actions">
          <button type="button" data-choice="mine">Keep mine</button>
          <button type="button" data-choice="theirs">Keep theirs</button>
          <button type="button" data-choice="merge">Merge</button>
        </div>
      </dialog>
    `;
  }
}

customElements.define("conflict-dialog", ConflictDialog);
