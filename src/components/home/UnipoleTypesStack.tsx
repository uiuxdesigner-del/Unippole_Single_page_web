/* eslint-disable @next/next/no-img-element */

"use client";

import { useLayoutEffect, useRef } from "react";
import type { CSSProperties } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

type UnipoleType = {
  number: string;
  eyebrow: string;

  titleLine1: string;
  titleLine2: string;

  badge: string;

  description: string;

  background: string;
  textColor: string;
  mutedColor: string;

  image: string;
  imageAlt: string;
  imagePosition: string;
  /** Optional crop for the taller mobile (≤480px) image area. */
  mobileImagePosition?: string;
};

const DECK_PERSPECTIVE_PX = 850;

const unipoleTypes: UnipoleType[] = [
  {
    number: "01",

    eyebrow: "STATIC OUTDOOR",

    titleLine1: "Standard",
    titleLine2: "Unipole",

    badge: "HIGH VISIBILITY",

    description:
      "Large-format static advertising built for long-distance visibility across high-traffic locations.",

    background:
      "radial-gradient(circle at 82% 70%, rgba(73, 66, 69, 0.52) 0%, rgba(32, 34, 36, 0) 39%), linear-gradient(135deg, #181a1c 0%, #111315 55%, #242326 100%)",

    textColor: "#ffffff",

    mutedColor: "#c7c8cc",

    /*
     * Standard outdoor billboard / unipole.
     */
    image:
      "https://images.unsplash.com/photo-1661810058714-a78a003af1b5?auto=format&fit=crop&w=1800&q=88",

    imageAlt:
      "Large roadside outdoor advertising billboard mounted on a tall structure",

    imagePosition: "50% 64%",
    mobileImagePosition: "38% 82%",
  },

  {
    number: "02",

    eyebrow: "DIGITAL OUTDOOR",

    titleLine1: "LED",
    titleLine2: "Unipole",

    badge: "DYNAMIC DISPLAY",

    description:
      "Dynamic high-impact digital displays designed for campaigns that demand movement, brightness and flexibility.",

    background: "linear-gradient(145deg, #ae1f31 0%, #781522 100%)",

    textColor: "#ffffff",

    mutedColor: "#f0cbd1",

    /*
     * Large digital advertising displays.
     */
    image:
      "https://images.unsplash.com/photo-1773578211773-772e80a2254b?auto=format&fit=crop&w=1800&q=88",

    imageAlt:
      "Large digital LED advertising displays in an urban outdoor environment",

    imagePosition: "50% 50%",
  },

  {
    number: "03",

    eyebrow: "CUSTOM FORMAT",

    titleLine1: "Special",
    titleLine2: "Unipole",

    badge: "CUSTOM BUILT",

    description:
      "Custom-engineered outdoor structures created around unique campaign ideas, locations and brand requirements.",

    background: "linear-gradient(145deg, #fd1f64 0%, #c90d46 100%)",

    textColor: "#ffffff",

    mutedColor: "#ffe0ea",

    /*
     * Large custom billboard / structural advertising frame.
     */
    image:
      "https://images.unsplash.com/photo-1585700201969-be9dd4e40aa1?auto=format&fit=crop&w=1800&q=88",

    imageAlt:
      "Large custom outdoor billboard structure supported by a central pole",

    imagePosition: "50% 47%",
  },

  {
    number: "04",

    eyebrow: "BRAND ENVIRONMENT",

    titleLine1: "Special",
    titleLine2: "Signage",

    badge: "BRAND IMPACT",

    description:
      "Distinctive signage solutions that turn structures and spaces into memorable branded experiences.",

    background: "linear-gradient(145deg, #8c031e 0%, #570012 100%)",

    textColor: "#ffffff",

    mutedColor: "#edc5cd",

    /*
     * Physical brand signage.
     */
    image:
      "https://images.unsplash.com/photo-1773609198856-125b83df4439?auto=format&fit=crop&w=1800&q=88",

    imageAlt:
      "Commercial building exterior featuring illuminated brand signage",

    imagePosition: "50% 54%",
    mobileImagePosition: "62% 80%",
  },
];

/* =========================================================
   COMMON CARD DESIGN
   Every card now follows exactly the same structure.
   ========================================================= */

function UnipoleCard({ item }: { item: UnipoleType }) {
  return (
    <div className="relative grid h-full min-h-[420px] grid-cols-1 grid-rows-[34%_1fr] overflow-hidden max-[481px]:min-h-0 max-[481px]:grid-rows-[minmax(0,1fr)_auto] lg:grid-cols-[46%_54%] lg:grid-rows-none">
      {/* =====================================================
          LEFT SIDE BACKGROUND EFFECTS
         ===================================================== */}

      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_70%_58%,rgba(255,255,255,0.045),transparent_34%)]" />

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[15%] bg-gradient-to-t from-black/25 to-transparent" />

      {/* =====================================================
          LEFT CONTENT
         ===================================================== */}

      <div
        className="
          relative z-10
          flex h-full flex-col justify-center
          px-6 py-4
          max-[481px]:px-5 max-[481px]:pb-5 max-[481px]:pt-4
          max-[481px]:[@media(max-height:640px)]:pb-4
          max-[481px]:[@media(max-height:640px)]:pt-3
          sm:px-9 sm:py-9
          lg:px-[clamp(2.75rem,4.8vw,5.25rem)]
          lg:py-[clamp(2.25rem,4.7vh,4.25rem)]
        "
      >
        <div>
          {/* Eyebrow */}

          <p
  className="
    text-[10px]
    font-normal
    uppercase
    tracking-[0.2em]
    sm:text-[11px]
    lg:text-[12px]
  "
  style={{
    color: item.mutedColor,
  }}
>
  {item.eyebrow}
</p>

          {/* Badge */}

          <span
            className="
              mt-4
              inline-flex
              min-h-10
              items-center
              rounded-[5px]
              bg-white
              px-4
              py-2
              text-[11px]
              font-bold
              uppercase
              tracking-[0.16em]
              text-black
              max-[481px]:mt-2.5
              max-[481px]:min-h-8
              max-[481px]:px-3
              max-[481px]:py-1.5
              max-[481px]:text-[10px]
              sm:mt-12
              sm:px-5
              sm:text-xs
              lg:min-h-[42px]
              lg:px-5
            "
          >
            {item.badge}
          </span>

          {/* Title */}

         <h3
  className="
    mt-3
    text-[clamp(2.3rem,7.1vw,7.15rem)]
    font-normal
    leading-[1.20]
    tracking-[-0.065em]
    max-[481px]:mt-2
    max-[481px]:text-[clamp(1.75rem,8.4vw,2.15rem)]
    max-[481px]:[@media(max-height:640px)]:text-[1.6rem]
    max-[481px]:leading-[1.08]
    sm:mt-7
  "
  style={{
    color: item.textColor,
  }}
>
  {item.titleLine1}

  <br />

  {item.titleLine2}
</h3>

          {/* Description */}

          <p
  className="
    mt-3
    max-w-[510px]
    text-[13px]
    font-regular
    leading-5
    max-[481px]:mt-2
    max-[481px]:min-h-[3lh]
    max-[359px]:min-h-[4lh]
    sm:mt-6
    sm:text-base
    sm:leading-7
    lg:text-[clamp(1rem,1.35vw,1.25rem)]
    lg:leading-[1.65]
  "
  style={{
    color: item.mutedColor,
  }}
>
  {item.description}
</p>
        </div>
      </div>

      {/* =====================================================
          RIGHT IMAGE
         ===================================================== */}

      <div className="relative z-10 order-first block h-full min-h-0 overflow-hidden lg:order-none">
        <img
          src={item.image}
          alt={item.imageAlt}
          className="
            absolute
            inset-0
            h-full
            w-full
            object-cover
            [object-position:var(--image-position)]
            max-[481px]:[object-position:var(--image-position-mobile)]
          "
          style={
            {
              "--image-position": item.imagePosition,
              "--image-position-mobile":
                item.mobileImagePosition ?? item.imagePosition,
            } as CSSProperties
          }
          loading={item.number === "01" ? "eager" : "lazy"}
          decoding="async"
        />

        {/*
         * Very small gradient where the photo meets the
         * content area. This avoids a harsh image seam
         * without changing the card structure.
         */}

        <div
          className="
            pointer-events-none
            absolute
            inset-y-0
            left-0
            w-[3%]
            bg-gradient-to-r
            from-black/10
            to-transparent
          "
        />
      </div>
    </div>
  );
}

/* =========================================================
   MAIN SECTION
   ========================================================= */

export default function UnipoleTypesStack() {
  const sectionRef = useRef<HTMLElement | null>(null);

  const headingRef = useRef<HTMLDivElement | null>(null);

  const deckRef = useRef<HTMLDivElement | null>(null);

  const cardsRef = useRef<Array<HTMLElement | null>>([]);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const deck = deckRef.current;

    if (!section || !deck) {
      return;
    }

    const cards = cardsRef.current.filter(
      (card): card is HTMLElement => card !== null,
    );

    if (!cards.length) {
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (prefersReducedMotion) {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    const context = gsap.context(() => {
      /* =====================================================
         CARD STACK SETTINGS
         ===================================================== */

      const CARD_GAP_PX = 30;

      /*
       * One edge visually opens while scrolling.
       */

      const EXIT_ROTATION_X = 17;

      /*
       * Bottom / near side becomes wider.
       */

      const EXIT_SCALE = 1.20;

      /*
       * Distance the outgoing card moves upward.
       */

      const EXIT_Y_PERCENT = -145;

      /*
       * Pause while card is fully visible.
       */

      const CARD_HOLD = 0.22;

      /*
       * Extra hold on the final card before the section releases.
       */

      const FINAL_HOLD = 0.4;

      /*
       * Page scroll (in viewport heights) per timeline second. One card
       * change is 1s transition + CARD_HOLD, i.e. ~0.8 of a screen.
       */

      const SCROLL_PER_SECOND = 0.65;

      /* =====================================================
         INITIAL DECK
         ===================================================== */

      gsap.set(deck, {
        isolation: "isolate",
      });

      cards.forEach((card, index) => {
        gsap.set(card, {
          yPercent: 0,

          y: index * CARD_GAP_PX,

          scale: 1,

          rotationX: 0,

          rotationY: 0,

          rotationZ: 0,

          autoAlpha: 1,

          transformOrigin: "50% 100%",

          backfaceVisibility: "hidden",

          force3D: true,
        });
      });

      /* =====================================================
         SCROLL TIMELINE
         ===================================================== */

      const timeline = gsap.timeline({
        defaults: {
          ease: "none",
        },
      });

      /* Small introduction hold */

      timeline.to({}, { duration: 0.18 });

      /* =====================================================
         CARD TRANSITIONS
         ===================================================== */

      for (
        let currentIndex = 0;
        currentIndex < cards.length - 1;
        currentIndex += 1
      ) {
        const currentCard = cards[currentIndex];

        const nextCard = cards[currentIndex + 1];

        const label = `transition-${currentIndex}`;

        timeline.addLabel(label);

        /* ---------------------------------------------------
           CURRENT CARD OPENS + MOVES UP
           --------------------------------------------------- */

        timeline.to(
          currentCard,
          {
            yPercent: EXIT_Y_PERCENT,

            rotationX: EXIT_ROTATION_X,

            scale: EXIT_SCALE,

            duration: 1,
          },

          label,
        );

        /* ---------------------------------------------------
           NEXT CARD SETTLES INTO ACTIVE POSITION
           --------------------------------------------------- */

        timeline.to(
          nextCard,
          {
            yPercent: 0,

            y: 0,

            scale: 1,

            rotationX: 0,

            rotationY: 0,

            rotationZ: 0,

            duration: 1,
          },

          label,
        );

        /* ---------------------------------------------------
           REMAINING CARDS STAY AS STACK
           --------------------------------------------------- */

        cards
          .slice(currentIndex + 2)
          .forEach((waitingCard, waitingIndex) => {
            timeline.to(
              waitingCard,

              {
                y: (waitingIndex + 1) * CARD_GAP_PX,

                duration: 1,
              },

              label,
            );
          });

        /* Resting point */

        timeline.to(
          {},

          {
            duration: CARD_HOLD,
          },
        );
      }

      /* Final card stays readable before the section releases. */

      timeline.to({}, { duration: FINAL_HOLD });

      /* =====================================================
         PIN + SCRUB
         The section pins at "top top" (the hero's skip glide lands on
         this trigger's start) and native page scroll scrubs the card
         timeline, so wheel, touchpad, touch, keys and scrollbar
         dragging all drive the same progress. Pin length comes from the
         timeline, i.e. from the actual card count.
         ===================================================== */

      const transitionMidpoints = cards
        .slice(0, -1)
        .map((_, k) => timeline.labels[`transition-${k}`] + 0.5);

      /* Rest ranges (timeline seconds) where a card is fully settled:
         the intro hold, each post-transition hold and the final hold. */

      const restRanges: Array<[number, number]> = [[0, 0.18]];

      cards.slice(0, -1).forEach((_, k) => {
        const settled = timeline.labels[`transition-${k}`] + 1;
        const isLast = k === cards.length - 2;

        restRanges.push([
          settled,
          isLast ? timeline.duration() : settled + CARD_HOLD,
        ]);
      });

      /* Gentle settle: only when scrolling stops mid-transition, ease to
         the nearest rest range edge. Inside a rest range nothing moves,
         and the start/end of the pin are rest ranges, so it never pulls
         the page into or back into the section. */

      const settleTo = (progress: number) => {
        const duration = timeline.duration();
        const time = progress * duration;

        if (restRanges.some(([from, to]) => time >= from && time <= to)) {
          return progress;
        }

        let best = time;
        let bestDistance = Infinity;

        restRanges.forEach(([from, to]) => {
          [from, to].forEach((edge) => {
            const distance = Math.abs(edge - time);
            if (distance < bestDistance) {
              bestDistance = distance;
              best = edge;
            }
          });
        });

        return best / duration;
      };

      let stepIndex = 0;
      section.dataset.stepIndex = "0";

      ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: () =>
          `+=${Math.round(
            timeline.duration() * window.innerHeight * SCROLL_PER_SECOND,
          )}`,
        pin: true,
        anticipatePin: 1,
        scrub: 0.2,
        animation: timeline,
        snap: {
          snapTo: settleTo,
          delay: 0.12,
          duration: { min: 0.15, max: 0.4 },
          ease: "power1.inOut",
          inertia: false,
        },
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          /* Front card index, read by the hero's "back to hero" edge check.
             Taken from scroll progress (not the scrubbed timeline time,
             which trails behind) so it always matches the scroll position. */
          const time = self.progress * timeline.duration();
          const next = transitionMidpoints.filter((mid) => time >= mid).length;

          if (next !== stepIndex) {
            stepIndex = next;
            section.dataset.stepIndex = String(next);
          }
        },
      });
    }, section);

    return () => {
      delete section.dataset.stepIndex;
      context.revert();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="unipole-types"
      className={[
        "relative min-h-screen overflow-hidden",

        "bg-[#f6f3ef]",

        "px-4 py-8",

        "sm:px-6 sm:py-10",

        "lg:px-10",

        "motion-reduce:overflow-visible",
      ].join(" ")}
    >
      <div
        className="
          mx-auto
          flex
          min-h-[calc(100vh-64px)]
          max-w-[1380px]
          flex-col
        "
      >
        {/* ===================================================
            SECTION HEADING
           =================================================== */}

        <div
          ref={headingRef}
          className="
            flex
            shrink-0
            items-end
            justify-between
            gap-8
            pb-5
            sm:pb-7
          "
        >
          <div className="max-w-3xl">
            {/* <div className="mb-3 flex items-center gap-2.5">
              <span className="h-[7px] w-[7px] rounded-full bg-[#d71920]" />

              <p
                className="
                  text-[10px]
                  font-semibold
                  uppercase
                  tracking-[0.22em]
                  text-[#d71920]
                  sm:text-[11px]
                "
              >
                Adinn Unipole
              </p>
            </div> */}

            <h2
              className="
              mt-14
              mb-5
              sm:mt-20
              sm:mb-10
                max-w-3xl
                text-[clamp(2.15rem,4.7vw,4.8rem)]
                font-medium
                leading-[1.20]
                tracking-[-0.055em]
                text-[#201d1c]
              "
            >
              Types of Unipoles
            </h2>
          </div>
        </div>

        {/* ===================================================
            CARD DECK
           =================================================== */}

        <div
          ref={deckRef}
          className={[
            "relative min-h-0 flex-1",

            "h-[56svh] min-h-[340px] sm:h-[62vh] sm:min-h-[420px]",

            "sm:min-h-[450px]",

            "lg:min-h-[500px]",

            "motion-reduce:h-auto",
          ].join(" ")}
        >
          {unipoleTypes.map((item, index) => {
            return (
              <div
                key={`${item.titleLine1}-${item.titleLine2}`}
                className={[
                  "absolute inset-0",

                  "isolate",

                  "motion-reduce:relative",

                  "motion-reduce:inset-auto",
                ].join(" ")}
                style={{
                  zIndex: unipoleTypes.length - index,

                  perspective: `${DECK_PERSPECTIVE_PX}px`,

                  perspectiveOrigin: "50% 50%",
                }}
              >
                <article
                  ref={(element) => {
                    cardsRef.current[index] = element;
                  }}
                  className={[
                    "relative h-full w-full translate-y-0",

                    "overflow-hidden rounded-[28px]",

                    "sm:rounded-[34px]",

                    "shadow-[0_30px_80px_rgba(38,25,20,0.14)]",

                    "transform-gpu will-change-transform",

                    "motion-reduce:mb-5",

                    "motion-reduce:transform-none",
                  ].join(" ")}
                  style={{
                    background: item.background,
                  }}
                >
                  <UnipoleCard item={item} />
                </article>
              </div>
            );
          })}
        </div>

        {/* ===================================================
            SCROLL HINT
           =================================================== */}

        <div
          className="
            flex
            shrink-0
            items-center
            justify-between
            pt-5
            text-[10px]
            font-medium
            uppercase
            tracking-[0.18em]
            text-[#8c8581]
            sm:pt-6
          "
        >
    

          
        </div>
      </div>
    </section>
  );
}