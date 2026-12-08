import Image from "next/image";

/** The maker's byline under the sign-in hero; opens their LinkedIn. */
export function MadeBy() {
  return (
    <p className="flex justify-center">
      <a
        href="https://www.linkedin.com/in/sdyr"
        target="_blank"
        rel="noopener noreferrer"
        className="pressable group inline-flex min-h-11 items-center gap-2.5 rounded-full py-1.5 pr-4 pl-1.5 text-footnote text-ink-2 hover:bg-fill"
      >
        {/* Sean's GitHub picture, kept in public/ at 112px, so it skips the optimizer and never waits on github.com. */}
        <Image
          src="/zelkim.jpg"
          alt=""
          width={36}
          height={36}
          unoptimized
          className="size-9 shrink-0 rounded-full bg-fill object-cover"
        />
        <span className="flex flex-col text-left leading-tight">
          <span>
            Made with <span aria-label="love">❤️</span> by
          </span>
          <span>
            <span className="font-semibold text-ink group-hover:underline">Sean Denzel Robenta</span> (zelkim)
          </span>
        </span>
      </a>
    </p>
  );
}
