import type { SyncState } from "../../domain/entities";
import { toUserSyncState } from "../../application/sync-state";

export class SyncStatus extends HTMLElement {
  state: SyncState = "synced";

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    this.textContent = toUserSyncState(this.state);
    this.className = `sync-status ${this.state}`;
    this.setAttribute("role", "status");
  }
}

customElements.define("sync-status", SyncStatus);
