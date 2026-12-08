"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { spring } from "@/components/motion";
import { Reveal } from "@/components/reveal/reveal";
import { Button } from "@/components/ui/button";
import { markRevealSeen } from "@/features/groups/actions";
import type { PersonDTO } from "@/features/shared/types";

/**
 * Plays the reveal on the first open after the draw, marks it seen only once
 * it has finished, and offers a replay afterwards. The page content is not
 * rendered while the reveal is up, so nothing spoils it.
 */
export function DrawnGroup({
  groupId,
  groupName,
  groupIcon,
  recipient,
  revealSeen,
  wishlist,
  children,
}: {
  groupId: string;
  groupName: string;
  groupIcon: string;
  recipient: PersonDTO;
  revealSeen: boolean;
  wishlist: ReactNode;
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
      {playing ? null : (
        <motion.div initial={revealSeen ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={spring.gentle}>
          {children}
          <div className="mt-8 flex justify-center">
            <Button variant="plain" icon="sparkle" onClick={() => setPlaying(true)}>
              Watch the reveal again
            </Button>
          </div>
        </motion.div>
      )}
    </>
  );
}
