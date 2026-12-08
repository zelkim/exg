import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { LockedCard } from "@/components/present/locked-card";
import { Presenter } from "@/components/present/presenter";
import { requireOnboardedUser } from "@/features/auth/queries";
import { getPresentation } from "@/features/presentation/queries";

export async function generateMetadata({ params }: PageProps<"/present/[groupId]">): Promise<Metadata> {
  const { groupId } = await params;
  const presentation = await getPresentation(groupId);
  return { title: presentation ? `Presenting ${presentation.group.name}` : "Present" };
}

/**
 * The organizer's big screen on event day. Outside the tab-bar layout: the
 * show fills the screen. Members are sent to the group page (they follow
 * along at /live), and a show that isn't open yet explains why.
 */
export default async function PresentPage({ params }: PageProps<"/present/[groupId]">) {
  const { groupId } = await params;
  const [, presentation] = await Promise.all([
    requireOnboardedUser(`/present/${groupId}`),
    getPresentation(groupId),
  ]);
  if (!presentation) notFound();
  if (!presentation.isOwner) redirect(`/groups/${groupId}`);

  const { state, group } = presentation;
  if (state.kind === "LOCKED") {
    return <LockedCard group={group} reason={state.reason} unlocksAt={state.unlocksAt} audience="organizer" />;
  }
  return <Presenter initial={presentation} />;
}
