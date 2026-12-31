export type AppRoute = "tasks" | "settings";

export function routeFromLocation(location: Location): AppRoute {
  return location.hash === "#settings" ? "settings" : "tasks";
}
