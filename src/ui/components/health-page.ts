import type { TaskService } from "../../application/task-service";
import type { HostConfiguration } from "../../domain/entities";
import type { VersionInfo } from "../../../deploy/pelican/serve";

type ServerStatus = "checking" | "ok" | "error";

export class HealthPage extends HTMLElement {
  service: TaskService | null = null;
  config: HostConfiguration | null = null;
  usesHomeAssistant = false;
  private serverStatus: ServerStatus = "checking";
  private serverMessage = "Checking the Pelican server...";
  private version: VersionInfo | null = null;
  private versionMessage = "Checking the running application version...";

  connectedCallback(): void {
    this.render();
    void this.checkServer();
    void this.checkVersion();
  }

  private async checkVersion(): Promise<void> {
    try {
      const response = await fetch("/version", { cache: "no-store" });
      if (!response.ok) throw new Error(`Version endpoint returned ${response.status}`);
      this.version = (await response.json()) as VersionInfo;
      this.versionMessage = "Running commit information is available.";
    } catch (error) {
      this.version = null;
      this.versionMessage = error instanceof Error ? error.message : "The running version could not be determined.";
    }
    this.render();
  }

  private async checkServer(): Promise<void> {
    try {
      const response = await fetch(this.config?.healthPath ?? "/healthz", { cache: "no-store" });
      if (!response.ok) throw new Error(`Health endpoint returned ${response.status}`);
      this.serverStatus = "ok";
      this.serverMessage = "Pelican server is responding.";
    } catch (error) {
      this.serverStatus = "error";
      this.serverMessage = error instanceof Error ? error.message : "The health endpoint could not be reached.";
    }
    this.render();
  }

  render(): void {
    const state = this.service?.state;
    const config = this.config;
    const connectionState = state?.connectionState ?? "idle";
    const connectionLabel = !this.usesHomeAssistant
      ? "Demo mode"
      : {
      idle: "Not tested",
      connecting: "Connecting",
      connected: "Connected",
      offline: "Offline",
      error: "Connection failed"
      }[connectionState];
    const connectionTone = !this.usesHomeAssistant ? "neutral" : connectionState === "connected" ? "good" : connectionState === "error" ? "bad" : "neutral";
    const serverTone = this.serverStatus === "ok" ? "good" : this.serverStatus === "error" ? "bad" : "neutral";
    const versionLabel = this.version?.upToDate === true ? "Up to date" : this.version?.upToDate === false ? "Update available" : "Unable to verify";
    const versionTone = this.version?.upToDate === true ? "good" : this.version?.upToDate === false ? "bad" : "neutral";
    const versionDetail = this.version
      ? `${this.version.commit?.slice(0, 8) ?? "unknown"} · ${this.version.branch ?? "detached"} · auto-update ${this.version.autoUpdate ? "on" : "off"}`
      : this.versionMessage;

    this.innerHTML = `
      <div class="health-page">
        <header class="health-header">
          <div>
            <p class="eyebrow">Diagnostics</p>
            <h1>Connection health</h1>
            <p class="health-intro">A quick check of the public app, Pelican proxy, and Home Assistant session.</p>
          </div>
          <a class="health-back" href="#tasks">Back to tasks</a>
        </header>
        <section class="health-summary ${connectionTone}">
          <span class="health-pulse"></span>
          <div>
            <strong>${connectionLabel}</strong>
            <span>${state?.error ? escapeHtml(state.error) : this.usesHomeAssistant ? "Home Assistant connection status from the current browser session." : "This build is using the local demo client; it is not connected to Home Assistant."}</span>
          </div>
        </section>
        <div class="health-grid">
          ${healthCheck("Pelican server", this.serverStatus === "checking" ? "Checking" : this.serverStatus === "ok" ? "Healthy" : "Unavailable", this.serverMessage, serverTone)}
          ${healthCheck("Browser network", navigator.onLine ? "Online" : "Offline", "navigator.onLine", navigator.onLine ? "good" : "bad")}
          ${healthCheck("Home Assistant", this.usesHomeAssistant ? connectionLabel : "Not configured", config?.homeAssistantOrigin ?? "Build has no VITE_HOME_ASSISTANT_ORIGIN", connectionTone)}
          ${healthCheck("Todo lists", state ? `${state.lists.length} available` : "Not loaded", this.usesHomeAssistant ? "Lists returned by Home Assistant" : "Demo data only", this.usesHomeAssistant && state?.lists.length ? "good" : "neutral")}
          ${healthCheck("Tasks", state ? `${state.tasks.length} loaded` : "Not loaded", this.usesHomeAssistant ? "Tasks in the selected list" : "Demo data only", this.usesHomeAssistant && state?.tasks.length ? "good" : "neutral")}
          ${healthCheck("Application version", versionLabel, versionDetail, versionTone)}
        </div>
        <section class="health-details">
          <h2>Proxy route</h2>
          <p>The browser should connect to <code>${escapeHtml(config?.homeAssistantOrigin ?? "not configured")}</code>, not directly to the internal Home Assistant hostname.</p>
          <p>In browser developer tools, look for a WebSocket ending in <code>/ha/api/websocket</code> and an <code>auth_ok</code> message.</p>
          <button class="health-retry" type="button">Run checks again</button>
        </section>
      </div>
    `;
    this.querySelector<HTMLButtonElement>(".health-retry")?.addEventListener("click", () => {
      this.serverStatus = "checking";
      this.serverMessage = "Checking the Pelican server...";
      this.version = null;
      this.versionMessage = "Checking the running application version...";
      this.render();
      void this.checkServer();
      void this.checkVersion();
    });
  }
}

function healthCheck(title: string, value: string, detail: string, tone: "good" | "bad" | "neutral"): string {
  return `
    <article class="health-check">
      <div class="health-check-heading"><span class="health-dot ${tone}"></span><h2>${title}</h2></div>
      <strong>${escapeHtml(value)}</strong>
      <p>${escapeHtml(detail)}</p>
    </article>
  `;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] ?? character);
}

customElements.define("health-page", HealthPage);
