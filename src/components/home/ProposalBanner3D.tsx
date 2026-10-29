"use client";

import type { MouseEvent } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight } from "lucide-react";

import { scrollToHash } from "@/hooks/useLenis";

/*
 * Inventory CTA banner: copy and actions over a night highway photo with a
 * lit unipole billboard. ≥482px uses the wide photo (billboard on the right,
 * copy on the left); phones (≤481px) use the portrait photo at the top of
 * the card with the copy over its sky and the buttons below it.
 */

const EASE = [0.22, 1, 0.36, 1] as const;

function navigate(event: MouseEvent<HTMLAnchorElement>, hash: string) {
  event.preventDefault();
  scrollToHash(hash);
}

/** `active` (banner in view) is exposed as `data-active`; the banner has no running animation to pause. */
export default function ProposalBanner3D({ active = true }: { active?: boolean }) {
  const reducedMotion = Boolean(useReducedMotion());
  const rise = (delay: number) => ({
    initial: reducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.35 },
    transition: { duration: reducedMotion ? 0.01 : 0.7, delay: reducedMotion ? 0 : delay, ease: EASE },
  });

  return (
    <article data-active={active} className="relative min-h-[470px] overflow-hidden rounded-[10px] bg-[#020611] max-[481px]:min-h-0 max-[481px]:rounded-[18px] max-[481px]:[container-type:inline-size] sm:col-span-2 lg:min-h-[500px] xl:col-span-2 2xl:col-span-3 2xl:min-h-[516px]">
      {/* Wide photo (1676×681), billboard kept in view on the right. Tablet: bottom 72% only, so the board stays clear of the copy */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 max-lg:top-auto max-lg:h-[72%] max-[481px]:hidden">
        <Image
          src="/images/cta-night-billboard-wide.webp"
          alt=""
          fill
          sizes="(max-width: 481px) 1px, (min-width: 1536px) 75vw, (min-width: 1024px) 66vw, 100vw"
          className="object-cover object-right"
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,#020611_0%,rgba(2,6,17,0)_32%),linear-gradient(90deg,rgba(2,6,17,0.72)_0%,rgba(2,6,17,0.45)_34%,rgba(2,6,17,0)_58%)] lg:bg-[linear-gradient(90deg,rgba(2,6,17,0.55)_0%,rgba(2,6,17,0.25)_36%,rgba(2,6,17,0)_55%)]" />
      </div>

      {/* Phone photo (834×961), faded into the card at the bottom */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 hidden aspect-[834/961] max-[481px]:block"
      >
        <Image
          src="/images/cta-night-billboard.webp"
          alt=""
          fill
          sizes="(max-width: 481px) 100vw, 1px"
          className="object-cover object-top"
        />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(2,6,17,0.55)_0%,rgba(2,6,17,0.25)_45%,transparent_70%),linear-gradient(180deg,rgba(2,6,17,0.25)_0%,transparent_30%,transparent_72%,#020611_100%)]" />
      </div>

      {/* Copy and actions */}
      <div className="relative z-10 flex h-full min-h-[inherit] flex-col justify-start px-6 py-9 max-[481px]:px-5 max-[481px]:pb-5 max-[481px]:pt-[13cqw] sm:justify-center sm:px-10 sm:py-12 lg:px-14 xl:px-16">
        <div className="max-w-[520px] max-[481px]:flex max-[481px]:min-h-[calc(102.23cqw+124px)] max-[481px]:max-w-none max-[481px]:flex-col sm:max-w-[48%] lg:max-w-[46%] 2xl:max-w-[44%]">
          <motion.h3
            className="text-[clamp(1.85rem,3.3vw,3.6rem)] font-bold min-[482px]:whitespace-nowrap leading-[1.06] tracking-[-0.035em] text-white max-[481px]:text-[clamp(1.55rem,9cqw,2.6rem)] max-[481px]:leading-[1.08]"
            {...rise(0.08)}
          >
            <span className="max-[481px]:block">Make Your</span>{" "}
            <span className="max-[481px]:block max-[481px]:text-adinn-red">Brand</span>
            <br className="max-[481px]:hidden" />
            <span className="max-[481px]:hidden"> </span>
            <span className="max-[481px]:block min-[482px]:bg-gradient-to-r min-[482px]:from-adinn-red min-[482px]:to-[#b8489a] min-[482px]:bg-clip-text min-[482px]:text-transparent">
              Impossible
            </span>{" "}
            <span className="max-[481px]:block">to Miss.</span>
          </motion.h3>

          <motion.p
            className="mt-5 max-w-[34rem] text-[15px] leading-7 text-white/80 max-[481px]:mt-4 max-[481px]:max-w-[46cqw] max-[481px]:text-[14px] max-[481px]:leading-[1.55] sm:text-base lg:text-[17px] 2xl:text-lg"
            {...rise(0.16)}
          >
            Explore premium unipole advertising opportunities designed for maximum visibility and impact.
          </motion.p>

          <motion.div className="mt-8 flex flex-wrap items-center gap-3 max-[481px]:mt-auto max-[481px]:flex-col max-[481px]:items-stretch max-[481px]:pt-6" {...rise(0.24)}>
            <a
              href="#contact"
              onClick={(event) => navigate(event, "#contact")}
              className="group inline-flex h-12 items-center gap-3 rounded-[14px] bg-adinn-red pl-5 pr-1.5 max-[481px]:h-[52px] max-[481px]:w-full max-[481px]:justify-between max-[481px]:rounded-[16px] max-[481px]:pl-5 max-[481px]:pr-2 max-[481px]:text-[15px] text-sm font-semibold text-white transition-colors duration-300 hover:bg-adinn-red-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Enquire Now
              <span className="flex h-9 w-9 items-center justify-center rounded-[11px] border border-white/15 bg-white/10 transition-transform duration-300 group-hover:-translate-y-px group-hover:translate-x-px">
                <ArrowUpRight size={16} strokeWidth={1.8} aria-hidden="true" />
              </span>
            </a>

            <a
              href="#inventory"
              onClick={(event) => navigate(event, "#inventory")}
              className="group inline-flex h-12 items-center gap-2 rounded-[14px] border border-white/35 px-5 max-[481px]:h-[52px] max-[481px]:w-full max-[481px]:justify-between max-[481px]:rounded-[16px] max-[481px]:pr-4 max-[481px]:text-[15px] text-sm font-semibold text-white transition-colors duration-300 hover:border-white/60 hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Explore Inventory
              <ArrowRight
                size={16}
                strokeWidth={1.8}
                aria-hidden="true"
                className="transition-transform duration-300 group-hover:translate-x-0.5"
              />
            </a>
          </motion.div>
        </div>
      </div>
    </article>
  );
}
