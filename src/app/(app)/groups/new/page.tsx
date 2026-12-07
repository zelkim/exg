import type { Metadata } from "next";
import { CreateGroupForm } from "@/components/groups/create-group-form";
import { PageHeader } from "@/components/shell/page-header";
import { requireOnboardedUser } from "@/features/auth/queries";

export const metadata: Metadata = { title: "New group" };

export default async function NewGroupPage() {
  const me = await requireOnboardedUser("/groups/new");
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="New group" back={{ href: "/", label: "Groups" }}>
        <p className="text-body text-ink-2">Set it up, invite people, and the app does the drawing.</p>
      </PageHeader>
      <CreateGroupForm myEmail={me.email} />
    </div>
  );
}
