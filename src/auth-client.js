import { createAuthClient } from '@neon/auth';
import { BetterAuthReactAdapter } from '@neon/auth/react/adapters';

export const authClient = createAuthClient(
  import.meta.env.VITE_NEON_AUTH_URL || 'https://ep-winter-haze-bi2ag5dp.neonauth.c-5.ap-southeast-1.aws.neon.tech/bhome/auth',
  { adapter: BetterAuthReactAdapter() }
);
