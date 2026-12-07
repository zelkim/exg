export type UsernameCheckDTO = {
  available: boolean;
  /** Present when not available or invalid, e.g. "That username is taken". */
  reason?: string;
};

export type AvatarDTO = { avatarUrl: string };

/**
 * Display pictures: JPEG, PNG or WebP, up to 8 MB, stored as 512px WebP.
 * HEIC is left out on purpose: the server cannot decode it, and iOS hands
 * over a JPEG instead when HEIC is not in the accept list.
 */
export const AVATAR_MAX_BYTES = 8 * 1024 * 1024;
export const AVATAR_ACCEPT = "image/jpeg,image/png,image/webp";
/** FormData field name that carries the file. */
export const AVATAR_FIELD = "file";
