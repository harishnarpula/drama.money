/**
 * Shared API configuration for user and admin requests.
 * Change `API_ENV` below between 'local' and 'live'.
 */
export type ApiEnvironment = 'local' | 'live'

const API_ENV: ApiEnvironment = 'live'

const API_ORIGINS: Record<ApiEnvironment, string> = {
  local: 'http://localhost:8080/api/drama-dot-money',
  live: 'https://meta.oxyglobal.tech/api/drama-dot-money',
}

export const API_CONFIG = {
  env: API_ENV,
  baseUrl: API_ORIGINS[API_ENV],
} as const
