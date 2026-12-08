/**
 * Demo data for local development. Idempotent: running it again resets the
 * demo users' wishlists and the demo groups to this exact state, and touches
 * nothing else. Sign in with GET /api/dev/sign-in?as=<username>.
 */
import "dotenv/config";
import { db } from "../src/lib/db";

const DAY = 86_400_000;
const days = (n: number) => new Date(Date.now() + n * DAY);

const PEOPLE = ["sean", "bea.santos", "migo", "trish_r", "paolo"] as const;
type Username = (typeof PEOPLE)[number];

type Item = { title: string; url?: string; price?: number; merchant?: string; note?: string; source?: "SHOPPING" | "MANUAL" };
const shop = (q: string) => `https://www.google.com/search?tbm=shop&gl=ph&q=${encodeURIComponent(q)}`;

const WISHLISTS: Record<Username, Item[]> = {
  sean: [
    { title: "Anker Soundcore Life Q30 Wireless Headphones", url: shop("Anker Soundcore Life Q30"), price: 3495, merchant: "Lazada", note: "Black, please", source: "SHOPPING" },
    { title: "Moleskine Classic Notebook, Large, Ruled", url: shop("Moleskine Classic Notebook Large"), price: 1250, merchant: "Fully Booked", source: "SHOPPING" },
    { title: "A really good bag of coffee beans", price: 600, note: "Anything from a local roaster", source: "MANUAL" },
  ],
  "bea.santos": [
    { title: "Stanley Quencher H2.0 Tumbler 40oz", url: shop("Stanley Quencher 40oz"), price: 2790, merchant: "Shopee", note: "Rose quartz if they have it", source: "SHOPPING" },
    { title: "LEGO Botanicals Bouquet of Roses", url: shop("LEGO Botanicals Bouquet of Roses"), price: 3299, merchant: "Toy Kingdom", source: "SHOPPING" },
    { title: "Scented soy candle", price: 450, note: "Something woody, not too sweet", source: "MANUAL" },
  ],
  migo: [
    { title: "JBL Go 4 Portable Bluetooth Speaker", url: shop("JBL Go 4"), price: 2999, merchant: "Abenson", source: "SHOPPING" },
    { title: "Uniqlo HEATTECH long sleeve, size L", price: 790, source: "MANUAL" },
  ],
  trish_r: [
    { title: "Fujifilm Instax Mini 12 Instant Camera", url: shop("Instax Mini 12"), price: 4499, merchant: "Lazada", note: "Pastel blue", source: "SHOPPING" },
    { title: "Instax Mini film, 20 pack", price: 899, source: "MANUAL" },
  ],
  paolo: [],
};

async function seedUsers() {
  const ids = {} as Record<Username, string>;
  for (const username of PEOPLE) {
    const email = `${username}@example.com`;
    const user = await db.user.upsert({
      where: { email },
      create: {
        id: `seed-${username.replace(/[^a-z]/g, "")}`,
        email,
        name: username,
        emailVerified: true,
        username,
        usernameKey: username,
        onboardedAt: new Date(),
      },
      update: { name: username, username, usernameKey: username, onboardedAt: new Date() },
    });
    ids[username] = user.id;

    await db.wishlistItem.deleteMany({ where: { userId: user.id } });
    await db.wishlistItem.createMany({
      data: WISHLISTS[username].map((item, position) => ({
        userId: user.id,
        title: item.title,
        url: item.url ?? null,
        price: item.price ?? null,
        merchant: item.merchant ?? null,
        note: item.note ?? null,
        source: item.source ?? "MANUAL",
        position,
      })),
    });
  }
  return ids;
}

async function seedGroups(u: Record<Username, string>) {
  const groupIds = ["demo-gathering", "demo-reveal", "demo-drawn", "demo-invite"];
  await db.group.deleteMany({ where: { id: { in: groupIds } } }); // cascades members, invites, assignments

  const members = (owner: Username, others: Username[]) => ({
    create: [owner, ...others].map((name, i) => ({
      userId: u[name],
      role: name === owner ? ("OWNER" as const) : ("MEMBER" as const),
      joinedAt: new Date(Date.now() - (10 - i) * 60_000),
    })),
  });
  const accepted = (groupId: string, owner: Username, others: Username[]) =>
    others.map((name) => ({
      groupId,
      email: `${name}@example.com`,
      token: `${groupId}-${name.replace(/[^a-z]/g, "")}-accepted`,
      status: "ACCEPTED" as const,
      invitedById: u[owner],
      userId: u[name],
      respondedAt: new Date(),
    }));
  const cycle = (groupId: string, order: Username[]) =>
    order.map((giver, i) => ({ groupId, giverId: u[giver], receiverId: u[order[(i + 1) % order.length]] }));

  // Sean organizes; Bea and Migo joined; waiting on Trish (has an account) and an address with no account.
  await db.group.create({
    data: {
      id: "demo-gathering",
      name: "Barkada Christmas",
      icon: "barkada",
      ownerId: u.sean,
      eventAt: days(20),
      budget: 1000,
      memberships: members("sean", ["bea.santos", "migo"]),
      invitations: {
        create: [
          { email: "trish_r@example.com", token: "demo-gathering-trish", invitedById: u.sean, lastSentAt: days(-1) },
          { email: "tito.boy@example.com", token: "demo-gathering-tito", invitedById: u.sean, lastSentAt: days(-1) },
        ],
      },
    },
  });
  await db.invitation.createMany({ data: accepted("demo-gathering", "sean", ["bea.santos", "migo"]) });

  // Drawn; Sean has not watched the reveal. He drew Bea, who has a wishlist.
  await db.group.create({
    data: {
      id: "demo-reveal",
      name: "Office Kris Kringle",
      icon: "customer-support",
      ownerId: u["bea.santos"],
      eventAt: days(10),
      budget: 500,
      status: "DRAWN",
      drawnAt: days(-0.1),
      memberships: members("bea.santos", ["sean", "migo", "trish_r"]),
    },
  });
  await db.invitation.createMany({ data: accepted("demo-reveal", "bea.santos", ["sean", "migo", "trish_r"]) });
  await db.assignment.createMany({ data: cycle("demo-reveal", ["sean", "bea.santos", "trish_r", "migo"]) });

  // Drawn; Sean already watched the reveal. He drew Paolo, whose wishlist is empty.
  await db.group.create({
    data: {
      id: "demo-drawn",
      name: "Family Exchange",
      icon: "family-and-relatives",
      ownerId: u.migo,
      eventAt: days(30),
      budget: 1500,
      status: "DRAWN",
      drawnAt: days(-3),
      memberships: members("migo", ["sean", "paolo", "trish_r"]),
    },
  });
  await db.membership.update({
    where: { groupId_userId: { groupId: "demo-drawn", userId: u.sean } },
    data: { revealSeenAt: days(-2) },
  });
  await db.invitation.createMany({ data: accepted("demo-drawn", "migo", ["sean", "paolo", "trish_r"]) });
  await db.assignment.createMany({ data: cycle("demo-drawn", ["sean", "paolo", "migo", "trish_r"]) });

  // Another group inviting sean@example.com, so his home screen shows an invitation.
  await db.group.create({
    data: {
      id: "demo-invite",
      name: "Badminton Club",
      icon: "sports-and-hobby-clubs",
      ownerId: u.trish_r,
      eventAt: days(14),
      budget: 800,
      memberships: members("trish_r", ["paolo"]),
      invitations: {
        create: [{ email: "sean@example.com", token: "demo-invite-sean", invitedById: u.trish_r, lastSentAt: days(-0.5) }],
      },
    },
  });
  await db.invitation.createMany({ data: accepted("demo-invite", "trish_r", ["paolo"]) });
}

async function main() {
  const ids = await seedUsers();
  await seedGroups(ids);
  console.log("[seed] demo users:", PEOPLE.join(", "));
  console.log("[seed] demo groups: demo-gathering, demo-reveal, demo-drawn (+ demo-invite inviting sean)");
  console.log("[seed] sign in: http://localhost:3000/api/dev/sign-in?as=sean");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
