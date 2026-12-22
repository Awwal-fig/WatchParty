import { AppShell } from "@/components/site/AppShell";
import { Sticker } from "@/components/ui/fun";
import { PopcornGame } from "@/components/ui/PopcornGame";
import { ButtonLink } from "@/components/ui/Button";

export const metadata = { title: "No such page — WatchParty" };

/** A wrong room code is the way most people arrive here, so the page
 *  says what to do about that. */
export default function NotFound() {
  return (
    <AppShell>
      <main className="flex flex-col items-center py-[var(--space-48)] text-center">
        <Sticker tone="red" >
          404
        </Sticker>
        <h1 className="mt-[var(--space-16)] text-m-display-md text-[color:var(--color-text-primary)] sm:text-display-md">
          Nothing is showing here.
        </h1>
        <p className="mt-[var(--space-16)] max-w-[46ch] text-body-lg text-[color:var(--color-text-secondary)]">
          If someone gave you a room code, enter it with Join with a code. A code
          stops working once the host closes the room.
        </p>
        <div className="mt-[var(--space-32)] flex flex-wrap justify-center gap-[var(--space-12)]">
          <ButtonLink size="lg" href="/?join">
            Join with a code
          </ButtonLink>
          <ButtonLink size="lg" variant="secondary" href="/">
            Back to the home page
          </ButtonLink>
        </div>
        <div className="mt-[var(--space-32)]">
          <PopcornGame />
        </div>
      </main>
    </AppShell>
  );
}
