"use client";

import { useMemo, useState } from "react";
import { Sticker, type Tone } from "@/components/ui/fun";
import { FAQ_CATEGORIES, FAQS, type FaqCategory } from "@/content/faqs";
import { cn } from "@/lib/cn";
import { AppShell } from "./AppShell";

export function HelpView() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<FaqCategory | "All">("All");
  const [open, setOpen] = useState<string | undefined>(FAQS[0].id);

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return FAQS.filter((faq) => {
      const inCategory = category === "All" || faq.category === category;
      const matches =
        !needle ||
        faq.question.toLowerCase().includes(needle) ||
        faq.answer.toLowerCase().includes(needle);
      return inCategory && matches;
    });
  }, [query, category]);

  const tones: Tone[] = ["amber", "green", "sky", "red", "brand"];
  const toneFor = (name: FaqCategory) =>
    tones[FAQ_CATEGORIES.indexOf(name) % tones.length];

  return (
    <AppShell current="help">
      <main>
        <header>
          <Sticker tone="sky" className="mb-[var(--space-16)]">
            No silly questions
          </Sticker>
          <h1 className="text-m-display-md text-[color:var(--color-text-primary)] sm:text-display-lg">
            Stuck? Start here.
          </h1>
          <p className="mt-[var(--space-12)] max-w-[54ch] text-body-lg text-[color:var(--color-text-tertiary)]">
            Quick answers about hosting, joining and watching together.
          </p>

          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search for an answer…"
            aria-label="Search for an answer"
            type="search"
            className="mt-[var(--space-24)] h-14 w-full max-w-[560px] rounded-full border border-[color:var(--color-border-default)] bg-[color:var(--color-bg-surface)] px-[var(--space-24)] text-body-md text-[color:var(--color-text-primary)] placeholder:text-[color:var(--color-text-tertiary)]"
          />

          <div className="mt-[var(--space-16)] flex flex-wrap gap-[var(--space-8)]">
            {(["All", ...FAQ_CATEGORIES] as const).map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={category === item}
                onClick={() => setCategory(item)}
                className={cn(
                  "min-h-[44px] cursor-pointer rounded-full px-[var(--space-20)] text-label-md transition duration-[var(--t-press)] active:scale-95",
                  category === item
                    ? "bg-[color:var(--color-bg-brand)] text-[color:var(--color-text-on-brand)]"
                    : "border border-[color:var(--color-border-default)] bg-[color:var(--color-bg-surface)] text-[color:var(--color-text-secondary)] hover:text-[color:var(--color-text-primary)]",
                )}
              >
                {item}
              </button>
            ))}
          </div>
        </header>

        <section className="mt-[var(--space-32)] grid items-start gap-[var(--space-16)] md:grid-cols-2">
          {shown.length === 0 ? (
            <p className="py-10 text-[color:var(--color-text-secondary)]">
              Nothing matches “{query}”. Try another word.
            </p>
          ) : null}

          {shown.map((faq) => {
            const isOpen = open === faq.id;
            return (
              <div
                key={faq.id}
                className={cn(
                  "group rounded-[20px] border bg-[color:var(--color-bg-surface)] p-[var(--space-20)] transition-colors",
                  isOpen
                    ? "border-[color:var(--color-border-focus)]"
                    : "border-[color:var(--color-border-subtle)]",
                )}
              >
                <Sticker tone={toneFor(faq.category)}>{faq.category}</Sticker>
                <h2 className="mt-[var(--space-12)]">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpen(isOpen ? undefined : faq.id)}
                    className="flex min-h-[44px] w-full cursor-pointer items-center gap-[var(--space-16)] text-left"
                  >
                    <span className="min-w-0 flex-1 text-h4 text-[color:var(--color-text-primary)]">
                      {faq.question}
                    </span>
                    <span
                      aria-hidden
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-bg-subtle)] text-xl text-[color:var(--color-text-primary)] transition-transform duration-[var(--t-reveal)]",
                        isOpen && "rotate-45",
                      )}
                    >
                      +
                    </span>
                  </button>
                </h2>
                {isOpen ? (
                  <p className="mt-[var(--space-8)] animate-[fade-in_250ms_ease-out] text-body-md text-[color:var(--color-text-secondary)]">
                    {faq.answer}
                  </p>
                ) : null}
              </div>
            );
          })}
        </section>
      </main>
    </AppShell>
  );
}
