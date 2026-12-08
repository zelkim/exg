// Owned by Designer 2 (illustrator).
// Register finished illustrations here. `<Illustration name="..."/>` shows a
// placeholder for any name that is not registered yet, so screens can ship
// first and pick the artwork up automatically.
import type { ComponentType, SVGProps } from "react";
import { EmptyGroups } from "./empty-groups";
import { EmptyWishlist } from "./empty-wishlist";
import { GiftTag } from "./gift-tag";
import { GiftTagBack, GiftTagFront } from "./gift-tag-faces";
import { Invite } from "./invite";
import { RevealGift } from "./reveal-gift";

import { SignInHero } from "./sign-in-hero";
import { Waiting } from "./waiting";

// Screens read these layouts (where live text sits on the artwork) from here.
export { giftTagLayout } from "./gift-tag";
export { giftTagFacesLayout } from "./gift-tag-faces";
export { revealGiftLayout } from "./reveal-gift";

export type IllustrationComponent = ComponentType<SVGProps<SVGSVGElement>>;

export const illustrations: Record<string, IllustrationComponent> = {
  "empty-groups": EmptyGroups,
  "empty-wishlist": EmptyWishlist,
  "gift-tag": GiftTag,
  "gift-tag-back": GiftTagBack,
  "gift-tag-front": GiftTagFront,
  "invite": Invite,
  "reveal-gift": RevealGift,
  "sign-in-hero": SignInHero,
  "waiting": Waiting,
};
