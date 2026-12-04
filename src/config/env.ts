/** Only nonsecret VITE_ variables may be exposed to browser bundles. */
const base = import.meta.env.VITE_API_BASE_URL as string | undefined;
if (!base) {
  throw new Error("Missing VITE_API_BASE_URL. See .env.example");
}
export const ENV = {
  apiBaseUrl: base.replace(/\/$/, ""),
  appName: (import.meta.env.VITE_APP_NAME as string | undefined) || "Jaga Parkir",
  demoMode: (import.meta.env.VITE_DEMO_MODE as string | undefined) !== "false",
} as const;
