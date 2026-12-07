/** A person as shown anywhere in the app. */
export type PersonDTO = {
  id: string;
  username: string;
  /** App-relative URL (`/api/images/...`) or null when no picture is set. */
  avatarUrl: string | null;
};

/** ISO 8601 UTC timestamp, e.g. "2026-12-24T10:00:00.000Z". */
export type IsoDateTime = string;

/** Whole Philippine pesos. */
export type Pesos = number;
