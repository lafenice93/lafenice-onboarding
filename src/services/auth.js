/**
 * auth.js — OAuth provider stubs.
 *
 * For production:
 *   - Apple:  https://developer.apple.com/sign-in-with-apple/
 *   - Google: https://developers.google.com/identity/gsi/web
 *   - Email:  pair with Supabase / Auth0 / NextAuth / Clerk
 */
const FAKE_DELAY = 500;
const delay = (ms) => new Promise((r) => setTimeout(r, ms));

export async function signInWithApple() {
  // TODO: Replace with real Apple Sign In SDK.
  await delay(FAKE_DELAY);
  return { provider: 'apple', id: 'apple_demo', displayName: 'LAFENICE Guest' };
}

export async function signInWithGoogle() {
  // TODO: Replace with Google Identity Services token client.
  await delay(FAKE_DELAY);
  return { provider: 'google', id: 'google_demo', displayName: 'LAFENICE Guest' };
}

export async function signInWithEmail(email) {
  // TODO: Replace with email/password or magic-link flow.
  await delay(FAKE_DELAY);
  return { provider: 'email', id: 'email_demo', email, displayName: email.split('@')[0] };
}

export async function signOut() {
  await delay(120);
  return true;
}
