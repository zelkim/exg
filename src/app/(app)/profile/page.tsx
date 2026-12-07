import type { Metadata } from "next";
import { ProfileForm } from "@/components/profile/profile-form";
import { PageHeader } from "@/components/shell/page-header";
import { requireOnboardedUser } from "@/features/auth/queries";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await requireOnboardedUser("/profile");
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Profile" />
      <ProfileForm user={user} />
    </div>
  );
}
