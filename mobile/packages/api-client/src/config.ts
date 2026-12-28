/**
 * API configuration.
 *
 * Defaults to the live NestJS API behind the shared HTTPS proxy. Override per
 * build with the `EXPO_PUBLIC_API_URL` env var (Expo inlines EXPO_PUBLIC_*
 * values at bundle time), e.g. for a local backend during development.
 */
export const API_CONFIG = {
  BASE_URL: (process.env.EXPO_PUBLIC_API_URL ?? "https://dreemnest.dandywaves.com/api").replace(/\/+$/, ""),
  TIMEOUT_MS: 15000,
  PRIVACY_URL: "https://dreemnest.dandywaves.com/privacy",
} as const;
