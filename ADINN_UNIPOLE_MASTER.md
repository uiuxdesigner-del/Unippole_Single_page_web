# ADINN UNIPOLE — MASTER CONTEXT
MODE: LOW_TOKEN
STACK: Next.js, React, TS, Tailwind, Three.js, R3F, GSAP
GOAL: Premium responsive unipole website
RULE: Preserve existing design and functionality.
AUDITED: 2026-10-13 (targeted searches; no code changed)

## SECTIONS
- Navbar: Rounded white, responsive
- Hero: Preserve existing design
- Unipole Types: Cards + animations
- Inventory: Listings + details
- GroundToSky: 8-stage interactive 3D
- DayNight: Day/night banner toggle
- CTA: Enquire Now / Explore Inventory
- Other sections: VERIFY

## GROUND_TO_SKY
FILE: GroundToSkySection.tsx
DESKTOP: Sticky 3D left, timeline right
MOBILE: Center heading > 3D > overlay stage card
REFERENCE: Approved mobile screenshot
CARDS: Fixed equal size, existing Types animation
NUMBERS: Center vertically with heading ONLY
STAGES: 8, preserve existing text
STAGE_8: Final Safety Inspection
STAGE_8_RINGS: Remove
COUNTERS: Remove STAGE XX/08 labels
3D: Preserve geometry, materials, lighting
CAMERA: Responsive, no cropped unipole
SCROLL: Native, no jitter or forced snapping

## DAY_NIGHT
DAY: /day-viewbanner.png
NIGHT: /night-viewbanner.png
LIGHTS: Top-mounted only
RULE: Preserve original image content

## RESPONSIVE
MOBILE: 320-480px
TABLET: 481-1024px
DESKTOP: 1025px+
RULE: No overflow, clipping or awkward spacing
EXCEPTION: Preserve approved GroundToSky layout
HOVER: Tailwind `hover:` (and `group-hover:`) only applies under `(hover: hover) and (pointer: fine)` (`@custom-variant hover` in `app/globals.css`); the footer keeps the default `(hover: hover)`. JS hover handlers (PillNav pills/logo/menu items, hero skip button) check `canHover()` from `lib/canHover.ts`; Header and PillSplash already ignore touch. FloatingSocialBubble `pointerenter` (freezes the bubble under the finger) is functional and left as is. Focus/active/selected states are unchanged

## DEVELOPMENT RULES
1. Read this MD first.
2. Inspect only relevant files.
3. Preserve existing working features.
4. No unnecessary redesign/refactoring.
5. Never invent content or routes.
6. Run targeted tests/build.
7. Update MD after verified changes.
8. Output <=5 lines; no code dump.

---

# AUDIT (verified)

## ROUTES
- `/` → `src/app/page.tsx` → `ClientApp` — DONE
- `not-found.tsx`, `error.tsx` — DONE
- `layout.tsx`: fonts Geist + Poppins (next/font/google), metadata title "ADINN UNIPOLE — Premium Outdoor Advertising" — DONE
- No `src/app/api` routes — single-page only

## PAGE ORDER (`src/components/ClientApp.tsx`)
Header → HeroScene → UnipoleTypesStack → WhatIsUnipoleSection → WhyChooseSection → InventorySection → DayNightCompare → GroundToSkySection → FaqSection → EnquirySection → FooterSection. Overlays: CampaignPlanDrawer, ProductModal, AddedToPlanToast. Wrapped in `CampaignPlanProvider`.

## COMPONENTS
| Area | Path | Status |
|---|---|---|
| Header / nav | `layout/Header.tsx`, `navigation/PillNav.tsx`, `layout/PillSplash.tsx` ; phones (≤480): hamburger opens a right-side drawer (framer-motion slide, `w-[min(80vw,360px)]`, `100dvh`, blurred/dimmed overlay, Home/About/Inventory + red Enquire Now). It closes on X, overlay, Escape, a link or the breakpoint; scroll is locked with lockScroll/unlockScroll and focus is trapped with useFocusTrap. 481–1023 keep the dropdown | DONE |
| Hero (3D globe/city) | `three/HeroScene.tsx`, `three/hero/*` (EarthGlobe, CitySite, HeroUnipole, geo, cityCreatives), `three/ShaderWarmup.tsx` | DONE |
| Hero (Silk, legacy) | `HomeSections.tsx#HeroSection`, `ui/Silk.tsx`, `HeroSection.module.css` | UNKNOWN (not rendered by ClientApp) |
| Unipole Types | `home/UnipoleTypesStack.tsx` (GSAP card deck, perspective 850). Scroll: ScrollTrigger pin at "top top" with `scrub: 0.2` driving the existing card timeline; pin length = timeline duration (from the card count, plus a 0.4s hold on the final card) × 0.65 viewport heights per second (~0.8 of a screen per card). Gentle snap: only when scrolling stops mid-transition does it ease (0.15–0.4s) to the nearest card rest edge; it never moves inside a rest range or at the pin edges. Replaced `useStepScroller` (window wheel/touch/key capture, locked Lenis glide-in, swallowed input mid-step, scrollbar skipped the deck). `data-step-index` (read by the hero's back-to-hero check) is set from scroll progress. Mobile (≤480): image row `minmax(0,1fr)` + text row `auto`; description reserves 3 lines (4 below 360px) so every card has the same image/text split; compact badge/title (smaller still on screens ≤640px tall); optional `mobileImagePosition` crop (cards 1 and 4) | DONE |
| About / Why / FAQ | `home/HomeSections.tsx` (WhatIsUnipole, WhyChoose, Faq). WhyChoose mobile (<768): one controls row below the cards, `grid-cols-[1fr_auto_1fr]` (px-5/sm:px-8): dots centred across the full width (`gap-2`), 40px `#EEEDF0` prev/next arrows right-aligned (`gap-2`); md+ unchanged (header arrows, dots `gap-3`) | DONE |
| About mobile (≤480) | Heading → description → sticky card sequence: a tall track (`card height + 3 × 70svh`) whose sticky child holds one 4:5 card (capped to the viewport, centred below the navbar). One ScrollTrigger (`gsap.matchMedia`, ≤480 only) maps track progress to `activeFeatureId` (card 1 → 2 → 3, then release). Cards swap with the existing About image transition; `#EEEDF0` info panel 14px from the bottom. The desktop list and image are hidden on phones; section `pb-10` on phones. ≥1024px: the section pins at "top top" for 3 × 0.8 viewport heights and scroll progress picks the feature (replaces `useStepScroller`, whose locked glide-in/wheel capture broke the Types → About hand-off). 481–1023: static list + image | DONE |
| About tablet (481–1023) | List shows all 3 features, but the image stays on feature 1 (the step scroller only runs ≥1024px) | TODO (decide whether tablet should also get the carousel) |
| BusinessGrowth / Industries | `HomeSections.tsx` exports, not rendered | DONE (intentionally hidden) |
| Inventory | `home/InventorySection.tsx`, `lib/inventory.ts`, `data/unipoles.ts`, `product/ProductModal.tsx` ; mobile (≤480): 2-column grid (`gap-3`), compact card (12px padding, 14px title, spec label/value stacked at 11.5px, 13px "View Details"); all module cards equal size; CTA banner (`ProposalBanner3D`) is content-height on phones (no 470px min; placeholder 22rem), with stacked full-width 48px buttons; module details modal hides the prev/next variation arrows below 640px (variation cards + keyboard arrows still switch variations); module details modal on phones (≤481): the whole dialog is one scroll area (`flex-col overflow-y-auto`, hidden scrollbar; `isModalScrollTarget` lets touch/wheel through anywhere in the dialog), close button `fixed` top-right (36px), image box `aspect-[16/10]`, compact 2-col variation cards (54px, `px-3 py-2.5`, 12.5/11px; selected black, unselected white with a neutral ring), tighter title/description/spec rows; the dialog has `data-lenis-prevent` so Lenis no longer swallows wheel scrolling in the details panel (desktop); phone filter tabs are an edge-to-edge horizontal swipe strip (hidden scrollbar, `snap-proximity`, right-edge `#f8f8f8` fade only while more tabs remain, edge guard against browser back/forward swipes) | DONE |
| CTA banner (Inventory) | `home/ProposalBanner3D.tsx` (dynamic import + in-view mount in InventorySection; same grid span/min-heights). Photo banner, no WebGL/SVG: ≥482 uses `/images/cta-night-billboard-wide.webp` (1676×681, cleaned crop of the desktop reference) `object-cover object-right` with a left navy overlay; copy left (`sm:max-w-[48%]`, `lg:46%`, `2xl:44%`), headline 2 lines "Make Your Brand / Impossible to Miss." (`whitespace-nowrap` ≥482, "Impossible" red→`#b8489a` gradient text); 482–1023 the photo fills only the bottom 72% (top fade) so the board stays clear of the copy. Phones (≤481): portrait `/images/cta-night-billboard.webp` (834×961) at the top, size container + `cqw` type, 4-line headline with "Brand" red, buttons 8px below the photo (`min-h-[calc(102.23cqw+124px)]` + `mt-auto`). No red accent line. `active` prop only sets `data-active`. `CTAUnipoleScene.tsx`/`ProceduralUnipole.tsx` no longer used by the banner. Both photos are low-res reference crops: replace with original renders when available | DONE |
| Day/Night | `home/DayNightCompare.tsx` (drag comparison) | DONE |
| GroundToSky | `home/GroundToSkySection.tsx` | DONE |
| Enquiry | `home/EnquirySection.tsx` | DONE |
| Footer | `home/FooterSection.tsx` (TextPressure, Google Fonts css2) | DONE |
| Campaign plan | `campaign/*`, `context/CampaignPlanContext.tsx`, `lib/campaign-plan.ts` | DONE |
| Config | `config/site.ts` (phone, WhatsApp, emails, social) | DONE |
| Hooks | `useLenis.ts`, `useReducedMotion.ts`, `useFocusTrap.ts`, `useStepScroller.ts` | DONE |
| Unused files | `home/GroundToSkyScene.tsx`, `three/UnipoleModel.tsx` (0 imports) | TODO (confirm and remove) |
| FloatingSocialBubble | `ui/FloatingSocialBubble.tsx` (commented out in layout) | UNKNOWN (keep/remove?) |

## DEPENDENCIES (package.json)
next 16.2.11 · react / react-dom 19.2.0 · three ^0.185.1 · @react-three/fiber ^9.8.1 · @react-three/drei ^10.7.9 · three-stdlib ^2.36.1 · gsap ^3.15.0 · framer-motion ^12.42.2 · lenis ^1.3.25 · tailwindcss ^4.2.1 · typescript ^5.8.3 · lucide-react ^0.575.0 · radix-ui ^1.6.7 · shadcn ^4.16.0 · clsx · tailwind-merge · class-variance-authority · tw-animate-css · eslint ^9.32.0 + eslint-config-next 16.2.11 · prettier ^3.7.3
Scripts: dev, build, start, lint (`eslint .`), format.

## ASSETS
- Logos: `/AdinnLogo.svg`, `/AdinnLogoWhite.svg`, `favicon.ico` — DONE
- Inventory: `/images/{400,500,600,800,900}mm.webp` — DONE
- About: `unipole-about.jpg`, `high-visibility.jpg`, `strategic-placement.jpg` — DONE (files exist)
- Why/others: `brand-recall.jpg`, `campaign-planning.jpg`, `creative-impact.jpg`, `day-night-presence.jpg`, `proposal-unipole.webp` — DONE
- Day/Night: `day-viewbanner.png`, `night-viewbanner.png`, served as `?v=20261014` (`BANNER_VERSION` in DayNightCompare.tsx, plus an `images.localPatterns` entry in next.config.ts). Next 16 caches optimized images by URL for 4h (disk + browser), so **bump both values whenever these files are replaced under the same name** Filenames are lowercase and must be exactly `*-viewbanner.png` (14 Oct: night file was saved as `night-viewbanner.png.png`, so it 404ed) — DONE
- Unreferenced older copies: `day-viewbanner1.png`, `night-viewbanner1.png` (Aug 4), `day-viewbanners.png`, `night-viewbanners.png` (Oct 13), `day-view.png`, `night-view.png` — TODO (cleanup)
- Earth textures: `/textures/earth/*` (2k + 4k, with CREDITS.txt) — DONE
- Models: only `/models/metro_train_low.glb`. No unipole GLB; GroundToSky + CTA are procedural — TODO (production GLB recommended)
- Unreferenced files: `unipole-abou.jpg`, `day-view.png`, `night-view.png` — TODO (cleanup)
- Unipole Types images are hot-linked from `images.unsplash.com` (4) — TODO (replace with local or licensed images)

## ANIMATION & SCROLL
- Lenis (`useLenis.ts`): duration 0.65, smoothWheel off when reduced motion is on; synced with ScrollTrigger; hash/nav glide — DONE
- GSAP ScrollTrigger: UnipoleTypes deck, About pin, GroundToSky stage sync — DONE
- GroundToSky mobile card: anchored at the bottom of the 3D view; bottom-up slide clipped to a fixed frame (Framer Motion), opacity always 1, fixed height (all stages stacked in one grid cell) — DONE
- GroundToSky mobile camera: `MobileCameraFit` fits the full unipole into the free area above the card (FOV + `setViewOffset`, measured via ResizeObserver); desktop/tablet keep 34° — DONE
- GroundToSky mobile progress dashes: centred vertically in the free 3D area above the card — DONE
- GroundToSky front panel install (Stage 7): runs over progress 0.775–0.905 (inside Stage 7, which used to start mid-Stage 6). Phase A (72%): crane-like curved swing (quadratic Bézier, easeInOutCubic, slight yaw/roll) from far off-screen upper right on the camera side to a staging point just in front of the frame. Phase B: easeOutCubic straight back to the seated position (unchanged final transform). Panel geometry, materials and all other stages untouched — DONE
- GroundToSky stage progression (all devices): the master ScrollTrigger is the only source of `activeIndex` (per-step `onEnter` setters removed; they made the stage flip back and forth). It ends on the non-sticky Stage 8 wrapper (`top <stuck heading bottom>`). Stage 8 is `sticky` below the heading for a `FINAL_STAGE_HOLD` (70svh) hold, then the heading, Stage 8 and the 3D view release together. Verified 1→8→next and 8→1 by wheel, and by scrollbar-style jumps — DONE
- GroundToSky mobile spacing: section `pb-0` (≤480) and invisible step column `-mt-[80svh]` (shorter dead lead-in before stage 1) — DONE
- STAGE XX/08 counters removed (mobile card + desktop overlay) — DONE
- STAGE_8_RINGS — UNKNOWN (only ring found is the stage-1 survey ring `ringGeometry` in the scene; the target was not identified)
- Reduced motion: hook + CSS `prefers-reduced-motion` + framer `useReducedMotion` — DONE
- ScrollTrigger creation order (all pins): ScrollTriggers refresh in creation order, so pinned sections must create their triggers in `useLayoutEffect`, in page order (Types → About → … → Ground-to-Sky). An About pin created in `useEffect` made Ground-to-Sky measure its triggers without About's pin spacer (~2.4 screens early: desktop stages faded out before reaching view and the 3D build ran ahead) — DONE

## RESPONSIVE BREAKPOINTS (actual)
- Tailwind defaults (sm 640, md 768, lg 1024, xl 1280) + `container-x` padding at 768 / 1280 (`globals.css`)
- GroundToSky phone layout uses `max-[481px]:` / `min-[481px]:` (Tailwind v4 `max-*` = width < N)
- Spec says tablet 481–1024 / desktop 1025+, but the code switches at lg = 1024 — UNKNOWN (1024px exact width not verified)

## APIS & INTEGRATIONS
- Enquiry: POST JSON → `https://adinndigital.com/api/adinnunipole/index_adinnunipole.php`; `ADMIN_EMAIL` constant in the component — DONE (server response not verified: UNKNOWN)
- WhatsApp: `wa.me/918929884894` via `buildWhatsAppUrl` — DONE
- Phone `tel:+918929884894`, mailto links — DONE
- Inventory map links: `maps.google.com` (`data/unipoles.ts`) — DONE
- Social URLs in `site.ts` are bare domains (instagram.com/, linkedin.com/, facebook.com/) — TODO (real profile URLs needed)
- No env vars / `.env` files used

## DEPLOYMENT
- `next.config.ts`: reactStrictMode, poweredByHeader false, `images.localPatterns` (versioned Day/Night banners + `/**` with no query for everything else) — DONE
- No vercel.json / Dockerfile / CI workflow found — UNKNOWN (hosting target)
- `tools/check-performance.mjs`, `tools/inspect-performance.mjs` (perf scripts) — DONE

## KNOWN ISSUES
1. `npm run lint` fails: 23 errors / 24 warnings in other files (e.g. `useReducedMotion.ts` set-state-in-effect). Build passes. — TODO
2. `src/app/page.tsx` has a stray trailing `import UnipoleTypesStack …` after the component. — TODO
3. `InventorySection.tsx` `FALLBACK_IMAGE = "/images/unipole/hero.webp"` — file missing. — TODO
4. `siteConfig.nav` lists `#locations` and `#campaigns`; no such section ids exist (nav is unused — Header has its own links). — TODO
5. `src/hooks/useStepScroller.ts` is now unused (Types and About moved to ScrollTrigger); 4 `GroundToSkySection.backup-*.tsx.bak` files in `src/components/home/`. — TODO (cleanup)
6. GroundToSky 320×568: the unipole is framed small (≈200px free area above the card), and the light tops sit level with the "Drag to rotate" pill. — UNKNOWN (accept?)
7. DayNight "top-mounted lights only" — UNKNOWN (baked into the banner images; not verifiable from code)
8. CLAUDE.md says the enquiry submission opens WhatsApp; the code POSTs to the PHP API (WhatsApp is a separate link). — UNKNOWN (which is intended)

## STATUS COUNT
UNKNOWN: 9 · TODO: 10
