import { createAuthClient } from '@neon/auth';

const AUTH_URL = import.meta.env.VITE_NEON_AUTH_URL || 'https://ep-winter-haze-bi2ag5dp.neonauth.c-5.ap-southeast-1.aws.neon.tech/bhome/auth';

// Shared token helper for both cloud loading and cloud saving.
// If the SDK cannot return a token, retry through Neon's managed token endpoint.
export async function getAccessToken() {
  try {
    const result = await authClient.token();
    const token = result?.data?.token || result?.token;
    if (typeof token === 'string' && token.split('.').length === 3) return token;
  } catch (error) {
    console.warn('Neon SDK token request failed; trying the managed token endpoint.', error);
  }

  const baseUrl = AUTH_URL.endsWith('/') ? AUTH_URL.slice(0, -1) : AUTH_URL;
  const response = await fetch(baseUrl + '/token', {
    method: 'GET',
    credentials: 'include',
    headers: { Accept: 'application/json' },
    cache: 'no-store'
  });
  const payload = await response.json().catch(() => ({}));
  const token = payload?.token || payload?.data?.token;
  if (response.ok && typeof token === 'string' && token.split('.').length === 3) return token;

  const detail = payload?.message || payload?.error || 'Neon did not return a secure access token (HTTP ' + response.status + ').';
  throw new Error('Your B-Home sign-in session could not be verified. ' + detail);
}

// B-Home uses Neon's vanilla client for native session and JWT methods.
export const authClient = createAuthClient(AUTH_URL);
