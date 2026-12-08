/**
 * Remembers on this device that the drawn name is hidden, so the server
 * renders the same state (no flash of the name). Kept out of the client
 * component: a server component importing from a "use client" file gets a
 * client reference, not the string.
 */
export const HIDE_RECIPIENT_COOKIE = "monitoa-hide-recipient";
