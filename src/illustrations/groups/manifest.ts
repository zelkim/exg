// Every group icon: the kind of group it stands for, its holiday name, and
// the set it was drawn in. The artwork is in ./<slug>.tsx and is registered
// in ./index.ts. This file has no React in it, so the server-side contract
// and validation can read it.

export type GroupIconEntry = {
  slug: string;
  /** The kind of group, as a person would pick it. */
  label: string;
  /** The holiday name shown with the icon. */
  name: string;
};

export type GroupIconSet = { key: string; title: string; about: string; icons: GroupIconEntry[] };

export const groupIconSets: GroupIconSet[] = [
  {
    key: "nice-list",
    title: "The Nice List",
    about: "Company: people and the office",
    icons: [
      { slug: "human-resources", label: "Human Resources", name: "Keepers of the Nice List" },
      { slug: "recruitment", label: "Recruitment", name: "The Elf Scouts" },
      { slug: "training", label: "Training", name: "Reindeer Flight School" },
      { slug: "workforce-management", label: "Workforce Management", name: "The Sleigh Schedulers" },
      { slug: "executive-office", label: "Executive Office", name: "The North Pole Suite" },
      { slug: "admin-and-facilities", label: "Admin and Facilities", name: "Keepers of the Lights" },
      { slug: "legal-and-compliance", label: "Legal and Compliance", name: "Naughty or Nice Court" },
    ],
  },
  {
    key: "santas-workshop",
    title: "Santa's Workshop",
    about: "Company: the business floor",
    icons: [
      { slug: "finance-and-accounting", label: "Finance and Accounting", name: "13th Month Heroes" },
      { slug: "sales", label: "Sales", name: "Sleigh the Quota" },
      { slug: "marketing", label: "Marketing", name: "Jingle All the Way" },
      { slug: "procurement", label: "Procurement", name: "Santa's Shoppers" },
      { slug: "customer-support", label: "Customer Support", name: "The Ho-Ho-Hotline" },
      { slug: "operations", label: "Operations", name: "The Workshop Crew" },
      { slug: "quality-assurance", label: "Quality Assurance", name: "Checking It Twice" },
    ],
  },
  {
    key: "midnight-workshop",
    title: "The Midnight Workshop",
    about: "Company: makers and shift teams",
    icons: [
      { slug: "it", label: "IT", name: "Tech the Halls" },
      { slug: "engineering", label: "Engineering", name: "The Tinker Elves" },
      { slug: "creative", label: "Creative", name: "The Gift Wrap Studio" },
      { slug: "graveyard-shift-team", label: "Graveyard Shift Team", name: "Night Owls of the North Pole" },
      { slug: "morning-shift-team", label: "Morning Shift Team", name: "Bibingka at Sunrise" },
      { slug: "midshift-team", label: "Midshift Team", name: "The Merienda Merrymakers" },
    ],
  },
  {
    key: "head-elves",
    title: "The Head Elves",
    about: "School orgs: officers and operations",
    icons: [
      { slug: "executive-board", label: "Executive Board", name: "The Star Council" },
      { slug: "secretariat", label: "Secretariat", name: "Santa's Scribes" },
      { slug: "finance", label: "Finance", name: "The Aguinaldo Vault" },
      { slug: "logistics", label: "Logistics", name: "Sleigh Dispatch" },
      { slug: "documentation", label: "Documentation", name: "The Snapshot Elves" },
      { slug: "external-affairs", label: "External Affairs / Sponsorships", name: "The Ninong and Ninang Hunters" },
      { slug: "internal-affairs", label: "Internal Affairs / Membership", name: "The Kris Kringle Circle" },
      { slug: "programs", label: "Programs", name: "The Party Planners" },
    ],
  },
  {
    key: "campus-carolers",
    title: "The Campus Carolers",
    about: "School orgs: voice and campus life",
    icons: [
      { slug: "marketing-and-publicity", label: "Marketing and Publicity", name: "The Carol Callers" },
      { slug: "creatives", label: "Creatives", name: "The Glitter and Glue Crew" },
      { slug: "publications", label: "Publications", name: "The Yuletide Press" },
      { slug: "academics", label: "Academics", name: "Top of the Tree" },
      { slug: "socio-civic-outreach", label: "Socio-Civic / Outreach", name: "Pamaskong Handog" },
      { slug: "sports", label: "Sports", name: "The Reindeer Games" },
      { slug: "culture-and-arts", label: "Culture and Arts", name: "The Nutcracker Troupe" },
    ],
  },
  {
    key: "noche-buena-table",
    title: "The Noche Buena Table",
    about: "Home and friends",
    icons: [
      { slug: "family-and-relatives", label: "Family and relatives", name: "The Noche Buena Clan" },
      { slug: "barkada", label: "Barkada / friend group", name: "The Monito Monita Barkada" },
      { slug: "batchmates-and-alumni", label: "Batchmates and alumni", name: "The Reunion Reindeer" },
      { slug: "housemates", label: "Housemates, roommates and dormmates", name: "Stockings by the Door" },
      { slug: "neighbours", label: "Neighbours", name: "The Karoling Kapitbahay" },
    ],
  },
  {
    key: "parol-parade",
    title: "The Parol Parade",
    about: "Communities",
    icons: [
      { slug: "church-groups", label: "Church groups", name: "The Simbang Gabi Choir" },
      { slug: "sports-and-hobby-clubs", label: "Sports and hobby clubs", name: "The Snowball League" },
      { slug: "online-communities", label: "Online communities", name: "Elves Online" },
      { slug: "volunteer-groups-and-ngos", label: "Volunteer groups and NGOs", name: "Santa's Helpers" },
      { slug: "small-business-staff", label: "Co-working space or small business staff", name: "The Little Shop of Cheer" },
    ],
  },
];

/** Shown for a group that has not picked an icon. */
export const DEFAULT_GROUP_ICON = "mystery-gift";

export const defaultGroupIcon: GroupIconEntry = {
  slug: DEFAULT_GROUP_ICON,
  label: "Any group",
  name: "The Mystery Gift",
};

/** Every icon a group may pick, the default included. */
export const groupIconSlugs: readonly string[] = [
  DEFAULT_GROUP_ICON,
  ...groupIconSets.flatMap((set) => set.icons.map((icon) => icon.slug)),
];

const bySlug = new Map<string, GroupIconEntry>(
  [defaultGroupIcon, ...groupIconSets.flatMap((set) => set.icons)].map((icon) => [icon.slug, icon]),
);

/** The entry for a stored slug, or the default when it is unset or no longer exists. */
export function groupIconEntry(slug: string | null | undefined): GroupIconEntry {
  return (slug && bySlug.get(slug)) || defaultGroupIcon;
}
