import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LiveClient } from "@/components/present/live-client";
import { requireOnboardedUser } from "@/features/auth/queries";
import { getPresentation } from "@/features/presentation/queries";

export async function generateMetadata({ params }: PageProps<"/live/[groupId]">): Promise<Metadata> {
  const { groupId } = await params;
  const presentation = await getPresentation(groupId);
  return { title: presentation ? `Live: ${presentation.group.name}` : "Live" };
}

/**
 * A member's phone during the show: mirrors the big screen, starting from
 * what the server says now and polling for each step after that.
 */
export default async function LivePage({ params }: PageProps<"/live/[groupId]">) {
  const { groupId } = await params;
  const [, presentation] = await Promise.all([requireOnboardedUser(`/live/${groupId}`), getPresentation(groupId)]);
  if (!presentation) notFound();
  return <LiveClient initial={presentation} />;
}
