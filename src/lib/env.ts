/**
 * Server configuration, read lazily so tests can change process.env.
 * Every value has a working local default; third-party keys are optional.
 */
const read = (name: string): string | undefined => {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
};

export const env = {
  get databaseUrl() {
    return read("DATABASE_URL") ?? "postgresql://exg:exg@localhost:5440/exg";
  },
  get appUrl() {
    return (read("BETTER_AUTH_URL") ?? "http://localhost:3000").replace(/\/+$/, "");
  },
  get authSecret() {
    const secret = read("BETTER_AUTH_SECRET");
    if (secret) return secret;
    if (process.env.NODE_ENV === "production") throw new Error("BETTER_AUTH_SECRET is not set");
    return "exg-local-development-secret-not-for-production";
  },
  get resendApiKey() {
    return read("RESEND_API_KEY");
  },
  get emailFrom() {
    return read("EMAIL_FROM") ?? "Secret Santa <onboarding@resend.dev>";
  },
  get googleClientId() {
    return read("GOOGLE_CLIENT_ID");
  },
  get googleClientSecret() {
    return read("GOOGLE_CLIENT_SECRET");
  },
  get googleEnabled() {
    return Boolean(this.googleClientId && this.googleClientSecret);
  },
  get braveApiKey() {
    return read("BRAVE_API_KEY");
  },
  /** How long a search's results are reused. Default one day. */
  get searchCacheTtlMs() {
    const seconds = Number(read("SEARCH_CACHE_TTL_SECONDS"));
    return (Number.isFinite(seconds) && seconds > 0 ? seconds : 24 * 60 * 60) * 1000;
  },
  s3: {
    get endpoint() {
      return read("S3_ENDPOINT") ?? "http://localhost:8333";
    },
    get region() {
      return read("S3_REGION") ?? "us-east-1";
    },
    get bucket() {
      return read("S3_BUCKET") ?? "exg";
    },
    get accessKeyId() {
      return read("S3_ACCESS_KEY_ID") ?? "exg-dev";
    },
    get secretAccessKey() {
      return read("S3_SECRET_ACCESS_KEY") ?? "exg-dev-secret";
    },
  },
};
