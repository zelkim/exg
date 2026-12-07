import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { magicLink } from "better-auth/plugins/magic-link";
import { magicLinkEmail } from "@/emails";
import { db } from "./db";
import { sendEmail } from "./email";
import { env } from "./env";

export const MAGIC_LINK_TTL_SECONDS = 15 * 60;

function createAuth() {
  return betterAuth({
    baseURL: env.appUrl,
    secret: env.authSecret,
    database: prismaAdapter(db, { provider: "postgresql" }),
    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
    },
    socialProviders: env.googleEnabled
      ? {
          google: {
            clientId: env.googleClientId!,
            clientSecret: env.googleClientSecret!,
            prompt: "select_account",
          },
        }
      : {},
    plugins: [
      magicLink({
        expiresIn: MAGIC_LINK_TTL_SECONDS,
        sendMagicLink: async ({ email, url }) => {
          await sendEmail({ to: email, ...magicLinkEmail({ url }) });
        },
      }),
      // Must stay last: copies Set-Cookie headers into Next's cookie store for server actions.
      nextCookies(),
    ],
  });
}

const globalForAuth = globalThis as unknown as { __exgAuth?: ReturnType<typeof createAuth> };

export const auth = globalForAuth.__exgAuth ?? createAuth();
if (process.env.NODE_ENV !== "production") globalForAuth.__exgAuth = auth;
