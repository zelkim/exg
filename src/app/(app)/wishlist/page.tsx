import type { Metadata } from "next";
import { PageHeader } from "@/components/shell/page-header";
import { WishlistEditor } from "@/components/wishlist/wishlist-editor";
import { getMyWishlist } from "@/features/wishlist/queries";

export const metadata: Metadata = { title: "Wishlist" };

export default async function WishlistPage() {
  const items = await getMyWishlist();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Wishlist">
        <p className="text-body text-ink-2">One list for every group you’re in. Only the person who draws you sees it.</p>
      </PageHeader>
      <WishlistEditor initialItems={items} />
    </div>
  );
}
