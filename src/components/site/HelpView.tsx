"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { FAQ_CATEGORIES, FAQS, type FaqCategory } from "@/content/faqs";
import { cn } from "@/lib/cn";
import { SiteFooter } from "./SiteFooter";
import { SiteNav } from "./SiteNav";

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

  return (
    <div className="relative flex min-h-viewport flex-col bg-bg">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-[60px] left-10 right-10 h-[700px]"
        style={{ backgroundImage: "var(--grad-ambient)" }}
      />

      <div className="relative">
        <SiteNav current="help" />
      </div>

      <main className="relative flex flex-1 flex-col">
        <section className="flex flex-col items-center gap-4 px-5 pb-8 pt-10 text-center md:gap-5 md:px-60 md:pb-8 md:pt-[72px]">
          <h1 className="text-gradient-headline font-display text-[40px] leading-[1.15] drop-shadow-[0_6px_24px_rgba(0,0,0,0.55)] md:text-[80px]">
            Help &amp; FAQs
          </h1>
          <p className="text-base font-medium text-white/90 md:text-xl">
            Quick answers about hosting, joining and watching together.
          </p>

          <div className="flex h-[52px] w-full items-center gap-3 rounded-xl border border-[#e0e3ea] bg-white px-4 shadow-[0_12px_32px_rgba(0,0,0,0.35)] md:h-[60px] md:px-5">
            <Image src="/ui/search.svg" alt="" width={22} height={22} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search for an answer…"
              aria-label="Search for an answer"
              className="min-w-0 flex-1 bg-transparent text-[15px] text-[#181c27] placeholder:text-[#6e7689] focus:outline-none md:text-[17px]"
            />
          </div>

          <div className="flex flex-wrap items-start justify-center gap-2.5">
            {(["All", ...FAQ_CATEGORIES] as const).map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={category === item}
                onClick={() => setCategory(item)}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-semibold transition",
                  category === item
                    ? "bg-[image:var(--grad-twilight)] text-white"
                    : "border border-border bg-surface text-secondary hover:text-white",
                )}
              >
                {item}
              </button>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-3 px-5 pb-14 pt-6 md:px-50 md:pb-14 lg:px-[200px]">
          {shown.length === 0 ? (
            <p className="py-10 text-center text-secondary">
              No answers match “{query}”. Try another word, or contact support
              below.
            </p>
          ) : null}

          {shown.map((faq) => {
            const isOpen = open === faq.id;
            return (
              <div
                key={faq.id}
                className={cn(
                  "flex flex-col gap-3 rounded-2xl px-5 py-5 transition-colors md:px-6 md:py-[22px]",
                  isOpen
                    ? "border-[1.5px] border-[color:var(--color-violet-light)] bg-surface-raised"
                    : "border border-border bg-surface",
                )}
              >
                <h2>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpen(isOpen ? undefined : faq.id)}
                    className="flex w-full items-center gap-4 text-left"
                  >
                    <span className="min-w-0 flex-1 text-base font-semibold text-white md:text-lg">
                      {faq.question}
                    </span>
                    <Image
                      src={isOpen ? "/ui/chevron-up.svg" : "/ui/chevron-down.svg"}
                      alt=""
                      width={24}
                      height={24}
                      className="shrink-0"
                    />
                  </button>
                </h2>
                {isOpen ? (
                  <p className="text-[15px] leading-[26px] text-secondary md:text-base">
                    {faq.answer}
                  </p>
                ) : null}
              </div>
            );
          })}
        </section>

        <section className="px-5 pb-16 md:px-[200px] md:pb-20">
          <div className="flex flex-col items-center gap-5 rounded-3xl bg-[image:var(--grad-modal)] px-6 py-8 text-center md:flex-row md:gap-6 md:px-10 md:py-9 md:text-left">
            <p aria-hidden className="text-[44px] leading-none">
              💬
            </p>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <h2 className="text-2xl font-bold text-white md:text-[28px]">
                Still need help?
              </h2>
              <p className="text-base text-white/90">
                Send us a message and we&apos;ll get back to you.
              </p>
            </div>
            <Button className="w-full md:w-auto">Contact support</Button>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
