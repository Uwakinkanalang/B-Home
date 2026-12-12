import { createAuthClient } from '@neon/auth';

// B-Home does not use React auth hooks, so use Neon's default vanilla
// Better Auth client for native session and JWT token methods.
export const authClient = createAuthClient(
  import.meta.env.VITE_NEON_AUTH_URL || 'https://ep-winter-haze-bi2ag5dp.neonauth.c-5.ap-southeast-1.aws.neon.tech/bhome/auth'
);
