export const loadCustomizePage = () => import("@/customize/CustomizePage").then((m) => ({ default: m.CustomizePage }));
export const loadSettingsPage = () => import("./SettingsPage").then((m) => ({ default: m.SettingsPage }));
export const loadPermissionLog = () => import("@/settings/PermissionLog").then((m) => ({ default: m.PermissionLog }));
export const loadStatsTab = () => import("@/stats/StatsTab").then((m) => ({ default: m.StatsTab }));
export const loadUsagePage = () => import("@/usage/UsagePage").then((m) => ({ default: m.UsagePage }));

export function preloadPages() {
  const run = () => [loadCustomizePage, loadSettingsPage, loadPermissionLog, loadStatsTab, loadUsagePage].forEach((load) => void load());
  if ("requestIdleCallback" in window) {
    const handle = window.requestIdleCallback(run);
    return () => window.cancelIdleCallback(handle);
  }
  const handle = setTimeout(run, 200);
  return () => clearTimeout(handle);
}
