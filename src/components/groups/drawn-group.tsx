"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Illustration } from "@/components/illustration";
import { spring } from "@/components/motion";
import { Reveal } from "@/components/reveal/reveal";
import { Button } from "@/components/ui/button";
import { markRevealSeen } from "@/features/groups/actions";
import type { PersonDTO } from "@/features/shared/types";

/**
 * Opens the reveal on the first visit after the draw, marks it seen only once
 * it has finished, and offers a replay afterwards. The page content is not
 * rendered until the draw has been revealed, so nothing spoils it: leaving the
 * reveal with "Not now" shows a prompt to see it instead.
 */
export function DrawnGroup({
  groupId,
  groupName,
  groupIcon,
  recipient,
  revealSeen,
  wishlist,
  header,
  children,
}: {
  groupId: string;
  groupName: string;
  groupIcon: string;
  recipient: PersonDTO;
  revealSeen: boolean;
  wishlist: ReactNode;
  /** The group's page header: shown whether or not the draw has been seen. */
  header: ReactNode;
  children: ReactNode;
}) {
  const router = useRouter();
  const [playing, setPlaying] = useState(!revealSeen);
  const [marked, setMarked] = useState(revealSeen);

  async function onFinish() {
    if (marked) return;
    setMarked(true);
    const result = await markRevealSeen({ groupId });
    if (!result.ok) setMarked(false);
  }

  return (
    <>
      <AnimatePresence>
        {playing ? (
          <motion.div key="reveal" exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
            <Reveal
              groupName={groupName}
              groupIcon={groupIcon}
              recipient={recipient}
              wishlist={wishlist}
              onFinish={onFinish}
              onClose={() => {
                setPlaying(false);
                router.refresh();
              }}
            />
          </motion.div>
        ) : null}
      </AnimatePresence>
      {playing ? null : !marked ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={spring.gentle}
          className="flex flex-col gap-8"
        >
          {header}
          <section aria-labelledby="unopened-heading" className="flex flex-col items-center gap-4 text-center">
            <Illustration name="reveal-gift" className="size-36" />
            <div className="flex flex-col gap-1">
              <h2 id="unopened-heading" className="font-display text-title text-ink">
                You haven’t seen your draw yet
              </h2>
              <p className="max-w-[32ch] text-subhead text-ink-2">
                Look when nobody is around to see who you got.
              </p>
            </div>
            <Button size="lg" icon="gift" className="w-full" onClick={() => setPlaying(true)}>
              See who you got
            </Button>
          </section>
        </motion.div>
      ) : (
        <motion.div
          initial={revealSeen ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={spring.gentle}
          className="flex flex-col gap-8"
        >
          {header}
          {children}
          <div className="flex justify-center">
            <Button variant="plain" icon="sparkle" onClick={() => setPlaying(true)}>
              Watch the reveal again
            </Button>
          </div>
        </motion.div>
      )}
    </>
  );
}
