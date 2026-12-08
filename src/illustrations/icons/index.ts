// Owned by Designer 2 (illustrator).
// Register finished icons here. `<Icon name="..."/>` shows a neutral
// placeholder glyph for any name that is not registered yet.
import type { ComponentType, SVGProps } from "react";
import { ArrowUpRightIcon } from "./arrow-up-right";
import { CalendarIcon } from "./calendar";
import { CameraIcon } from "./camera";
import { CheckIcon } from "./check";
import { ChevronLeftIcon } from "./chevron-left";
import { ChevronRightIcon } from "./chevron-right";
import { ClockIcon } from "./clock";
import { CloseIcon } from "./close";
import { DragHandleIcon } from "./drag-handle";
import { EllipsisIcon } from "./ellipsis";
import { EyeIcon } from "./eye";
import { EyeOffIcon } from "./eye-off";
import { GiftIcon } from "./gift";
import { LinkIcon } from "./link";
import { MailIcon } from "./mail";
import { PencilIcon } from "./pencil";
import { PersonPlusIcon } from "./person-plus";
import { PesoIcon } from "./peso";
import { PhotoIcon } from "./photo";
import { PlusIcon } from "./plus";
import { RefreshIcon } from "./refresh";
import { SearchIcon } from "./search";
import { SparkleIcon } from "./sparkle";
import { TabGroupsIcon } from "./tab-groups";
import { TabGroupsFillIcon } from "./tab-groups-fill";
import { TabProfileIcon } from "./tab-profile";
import { TabProfileFillIcon } from "./tab-profile-fill";
import { TabWishlistIcon } from "./tab-wishlist";
import { TabWishlistFillIcon } from "./tab-wishlist-fill";
import { TrashIcon } from "./trash";

export type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

export const icons: Record<string, IconComponent> = {
  "arrow-up-right": ArrowUpRightIcon,
  "calendar": CalendarIcon,
  "camera": CameraIcon,
  "check": CheckIcon,
  "chevron-left": ChevronLeftIcon,
  "chevron-right": ChevronRightIcon,
  "clock": ClockIcon,
  "close": CloseIcon,
  "drag-handle": DragHandleIcon,
  "ellipsis": EllipsisIcon,
  "eye": EyeIcon,
  "eye-off": EyeOffIcon,
  "gift": GiftIcon,
  "link": LinkIcon,
  "mail": MailIcon,
  "pencil": PencilIcon,
  "person-plus": PersonPlusIcon,
  "peso": PesoIcon,
  "photo": PhotoIcon,
  "plus": PlusIcon,
  "refresh": RefreshIcon,
  "search": SearchIcon,
  "sparkle": SparkleIcon,
  "tab-groups": TabGroupsIcon,
  "tab-groups-fill": TabGroupsFillIcon,
  "tab-profile": TabProfileIcon,
  "tab-profile-fill": TabProfileFillIcon,
  "tab-wishlist": TabWishlistIcon,
  "tab-wishlist-fill": TabWishlistFillIcon,
  "trash": TrashIcon,
};
