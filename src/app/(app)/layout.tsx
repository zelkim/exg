import { TabBar } from "@/components/shell/tab-bar";
import { requireOnboardedUser } from "@/features/auth/queries";

/** Every screen with the tab bar needs a signed-in, onboarded user. */
export default async function SignedInLayout({ children }: LayoutProps<"/">) {
  await requireOnboardedUser();
  return (
    <>
      <main className="flex flex-1 flex-col pb-[calc(var(--tabbar-height)+var(--safe-bottom)+32px)]">{children}</main>
      <TabBar />
    </>
  );
}
