---
name: NOMAD Motion
description: Full-bleed editorial hospitality & luxury mobility system for Marrakech (cars, motos, penthouses, and Palmeraie villas) with adaptive light/dark contrast and Liquid Glass controls.
colors:
  terracotta: "#924622"
  on-terracotta: "#FFFFFF"
  sand-tint: "#F5ECE6"
  on-sand-tint: "#221A16"
  success: "#166534"
  on-success: "#FFFFFF"
  light-primary: "#111111"
  light-on-primary: "#FFFFFF"
  light-secondary: "#924622"
  light-background: "#FFFFFF"
  light-surface: "#FFFFFF"
  light-surface-container-low: "#F7F7F8"
  light-surface-container: "#F1F1F3"
  light-surface-container-high: "#E8E8EC"
  light-on-surface: "#111111"
  light-on-surface-variant: "#5C5C64"
  light-outline: "#73737C"
  light-outline-variant: "#E2E2E6"
  dark-primary: "#FFFFFF"
  dark-on-primary: "#111111"
  dark-secondary: "#FFB596"
  dark-on-secondary: "#581E00"
  dark-background: "#111111"
  dark-surface: "#161618"
  dark-surface-container-low: "#1E1E22"
  dark-surface-container: "#26262B"
  dark-on-surface: "#FFFFFF"
  dark-on-surface-variant: "#B4B4BC"
  dark-outline: "#8E8E98"
  dark-outline-variant: "#323238"
typography:
  display:
    fontFamily: "\"Plus Jakarta Sans\", sans-serif"
    fontSize: "64px"
    fontWeight: 600
    lineHeight: "68px"
    letterSpacing: "-1.92px"
  display-md:
    fontFamily: "\"Plus Jakarta Sans\", sans-serif"
    fontSize: "48px"
    fontWeight: 500
    lineHeight: "54px"
    letterSpacing: "-1.44px"
  editorial:
    fontFamily: "\"Playfair Display\", serif"
    fontSize: "64px"
    fontWeight: 400
    lineHeight: "68px"
    letterSpacing: "-1.28px"
  headline:
    fontFamily: "\"Plus Jakarta Sans\", sans-serif"
    fontSize: "36px"
    fontWeight: 500
    lineHeight: "42px"
    letterSpacing: "-0.9px"
  title:
    fontFamily: "\"Plus Jakarta Sans\", sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: "26px"
    letterSpacing: "-0.3px"
  body:
    fontFamily: "\"Plus Jakarta Sans\", sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: "24px"
    letterSpacing: "0px"
  label:
    fontFamily: "\"Plus Jakarta Sans\", sans-serif"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: "18px"
    letterSpacing: "0px"
  mono:
    fontFamily: "\"Red Hat Mono\", monospace"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: "16px"
    letterSpacing: "0.2px"
rounded:
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  full: "9999px"
spacing:
  gutter-xs: "4px"
  gutter-sm: "8px"
  gutter-md: "16px"
  gutter-lg: "24px"
  gutter-xl: "32px"
  section-sm: "48px"
  section-lg: "80px"
  page-margin: "24px"
components:
  button-primary:
    backgroundColor: "{colors.light-primary}"
    textColor: "{colors.light-on-primary}"
    rounded: "{rounded.md}"
    padding: "14px 28px"
  button-primary-dark:
    backgroundColor: "{colors.dark-primary}"
    textColor: "{colors.dark-on-primary}"
    rounded: "{rounded.md}"
    padding: "14px 28px"
  pill-navbar:
    backgroundColor: "rgba(255, 255, 255, 0.12)"
    textColor: "{colors.dark-on-surface}"
    rounded: "{rounded.full}"
    padding: "8px 12px 8px 20px"
  liquid-glass-search:
    backgroundColor: "rgba(255, 255, 255, 0.90)"
    textColor: "{colors.light-on-surface}"
    rounded: "{rounded.lg}"
    padding: "10px 10px 10px 24px"
  catalog-card:
    backgroundColor: "{colors.light-surface-container-low}"
    textColor: "{colors.light-on-surface}"
    rounded: "{rounded.lg}"
    padding: "16px"
  chip-spec:
    backgroundColor: "{colors.light-surface}"
    textColor: "{colors.light-on-surface}"
    rounded: "{rounded.full}"
    padding: "2px 10px"
---

# Design System: NOMAD Motion

## Overview

**Creative North Star: "Full-Bleed Editorial Concierge"**

NOMAD Motion unifies Marrakech luxury ground mobility (Range Rover, Porsche, Mercedes G63, Yamaha TMAX, R1, Ducati) and private architectural stays (Palmeraie villas, Médina riads, Guéliz and Hivernage penthouses) inside one high-contrast, photography-led editorial system. Surfaces stay quiet and architectural so full-bleed photography carries warmth and atmosphere, while typographic contrast between geometric sans (`Plus Jakarta Sans`) and italic serif (`Playfair Display`) frames every itinerary.

The interface supports both crisp daylight surfaces (`#FFFFFF` / `#F7F7F8`) and high-contrast nocturnal surfaces (`#111111` / `#161618`) toggled via `html.dark` from the floating glassmorphic `Navbar`. Translucent **Liquid Glass** panels (`backdrop-filter: blur(24px) saturate(180%)`) bridge photographic hero scenes and functional search or booking controls without heavy chrome.

**Key Characteristics:**
- Edge-to-edge photographic hero opening with sky-centered typography, live GSAP `TextPlugin` typing loop, and scroll-scrubbed parallax.
- Floating Apple-inspired stadium pill `Navbar` (`rounded-full`) with adaptive contrast over dark heroes vs. scrolled light sections.
- Dual-mode color discipline: deep terracotta (`#924622`) and obsidian (`#111111`) on light grounds; warm peach-terracotta (`#FFB596`) and pure white (`#FFFFFF`) on `#111111` dark grounds.
- Choreographed GSAP entrances and `.creative-btn` light-shimmer interactions, fully gated by `prefers-reduced-motion`.

## Colors

The palette pairs neutral obsidian/alabaster architectural grounds with a single Marrakech terracotta accent (`#924622` in light mode, `#FFB596` in dark mode).

### Primary
- **Obsidian Ink** (`#111111`): Light-mode primary CTA fills (`light-primary`), high-emphasis headings, and active filter pills.
- **Alabaster Light** (`#FFFFFF`): Light-mode ground (`light-background` / `light-surface`) and dark-mode primary CTA fills (`dark-primary`) with `#111111` ink (`dark-on-primary`).

### Secondary
- **Marrakech Terracotta** (`#924622`): Light-mode brand italic wordmark, search/modal icons, star ratings, and focus rings (`terracotta` / `light-secondary`).
- **Sunlit Terracotta** (`#FFB596`): Dark-mode accent (`dark-secondary`) used for italic hero phrases, dark-surface icons, badge highlights, and dark-mode focus rings.
- **Sand Tint** (`#F5ECE6` with `#221A16` ink): Warm highlight chip fill in light mode (`sand-tint` / `on-sand-tint`) for engine displacement, horsepower, floor, and domain area tags.
- **Success Emerald** (`#166534`): Reservation confirmation feedback in light mode (`success`), paired with `emerald-400` (`#34D399`) on dark surfaces.

### Neutral
- **Light Surface Containers**: `#F7F7F8` (`light-surface-container-low`) for vehicle/property cards, filter wells, and footer; `#F1F1F3` (`light-surface-container`) for image placeholders; `#E8E8EC` (`light-surface-container-high`) for elevated neutral fills.
- **Light Text & Borders**: `#111111` (`light-on-surface`), `#5C5C64` (`light-on-surface-variant`), `#73737C` (`light-outline`), `#E2E2E6` (`light-outline-variant`).
- **Dark Grounds & Containers**: `#111111` (`dark-background`), `#161618` (`dark-surface`) for elevated cards/modals/footer, `#1E1E22` (`dark-surface-container-low`) for nested inputs and chips, `#26262B` (`dark-surface-container`) for image frames and mobile action bars.
- **Dark Text & Borders**: `#FFFFFF` (`dark-on-surface`), `#B4B4BC` (`dark-on-surface-variant`), `#8E8E98` (`dark-outline`), `#323238` (`dark-outline-variant`).

### Named Rules
**The Adaptive Terracotta Rule.** Never place `#924622` (`text-terracotta`) directly onto `#111111` or `#161618` dark surfaces; always pair it with `dark:text-dark-secondary` (`#FFB596`) so icons, italics, and labels maintain WCAG AA/AAA contrast.

## Typography

**Display Font:** `"Plus Jakarta Sans"`, sans-serif  
**Editorial Font:** `"Playfair Display"`, serif (italic emphasis paired inline with display headlines)  
**Label/Mono Font:** `"Red Hat Mono"`, monospace (tabular rates, dual-currency EUR lines, airport codes, and horsepower/displacement badges)

**Character:** Tightly tracked geometric display type (`-0.03em`) conveys modern precision for vehicles, contrasted with editorial italic serif phrases (`Marrakech`, `Range Rover.`, `Villas Palmeraie`) for hospitality warmth.

### Hierarchy
- **Display Large** (`600`, `64px` desktop / `32px` mobile, `68px` / `36px` line-height, `-1.92px` tracking): Hero `<h1>` only; paired with inline `Playfair Display` italic typing phrase on its own `whitespace-nowrap` line.
- **Display Medium** (`500`, `48px` desktop / `28px` mobile, `54px` / `34px` line-height, `-1.44px` tracking): Manifesto `<h2>`, section counters (`tabular-nums`), and concierge banner headline.
- **Headline Large** (`500`, `36px` desktop / `24px` mobile, `42px` / `30px` line-height, `-0.9px` tracking): Section titles (`#categories`, `#fleet`) and modal titles (`24px` `headline-md`).
- **Title Large / Medium** (`600`, `20px` / `16px`, `26px` / `22px` line-height): Card titles, search bar field values, and footer column headings.
- **Body Large / Medium** (`400`, `16px` / `14px`, `24px` / `21px` line-height): Lead descriptions (`max-w-lg` / `max-w-2xl`) and card metadata.
- **Label & Mono** (`500`, `14px` `label-lg` / `12px` `label-sm` / `12px` `mono-sm`): Navigation links, pills, form labels, and `tabular-nums` MAD/EUR pricing.

### Named Rules
**The Locked Typing Line Rule.** Animated `TextPlugin` display phrases inside `<h1>` must sit on a dedicated `flex items-baseline justify-center whitespace-nowrap` line with `min-h-[1.18em]` and no `text-balance` on the parent heading, preventing mid-word line-break jumps as characters type.

## Layout

Content spans a centered `max-w-[1360px]` container with `px-gutter-md` (`16px`) / `px-gutter-lg` (`24px`) on mobile and `lg:px-12` (`48px`) on desktop. Sections alternate between edge-to-edge full-bleed photographic moments (`#hero-stage`) and breathable grid rhythms (`py-section-sm` `48px` mobile, `py-section-lg` `80px` desktop).

- **Hero Stage (`#hero-stage`)**: Full-bleed `min-h-[560px] sm:min-h-[680px] lg:min-h-[840px]` with sky-centered copy (`pt-24 sm:pt-28 lg:pt-32`) clearing the fixed floating `Navbar`, and `object-[70%_bottom] sm:object-bottom` framing so both the SUV and motorcycle remain visible on `390px` mobile screens.
- **Floating Search Anchor**: Anchored with `-mt-8 sm:-mt-10 lg:-mt-12` directly over the bottom fade of `#hero-stage` (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto]`).
- **Category Bento**: Horizontal `snap-x` scroll carousel (`w-72`) on mobile expanding to `lg:grid-cols-4` with alternating `lg:mt-8` vertical stagger on desktop.
- **Fleet & Stays Grid**: `grid-cols-1 md:grid-cols-2 lg:grid-cols-3` with `gap-gutter-lg` (`24px`) and equal-height `h-full` cards.

## Elevation & Depth

Surfaces rely primarily on tonal contrast and `1px` hairline borders (`light-outline-variant` `#E2E2E6` / `dark-outline-variant` `#323238`) rather than heavy drop shadows. Shadows are reserved for floating glass overlays and interactive hover states.

### Shadow Vocabulary
- **Navbar Glass (Dark Hero)** (`0 8px 32px rgba(0, 0, 0, 0.12)`): Floating stadium pill over `#hero-stage`.
- **Navbar Glass (Scrolled Light)** (`0 8px 32px rgba(0, 0, 0, 0.08)`): Frosted `bg-white/80` pill over scrolled light sections.
- **Navbar Glass (Scrolled Dark)** (`0 10px 34px rgba(0, 0, 0, 0.45)`): `bg-neutral-950/75` pill in dark mode over scrolled content.
- **Liquid Glass Light** (`0 14px 40px -12px rgba(17, 17, 17, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.96), inset 0 -1px 0 rgba(17, 17, 17, 0.06)`): Floating search bar surface.
- **Liquid Glass Dark** (`0 18px 44px -12px rgba(0, 0, 0, 0.52), inset 0 1px 0 rgba(255, 255, 255, 0.16), inset 0 -1px 0 rgba(0, 0, 0, 0.38)`): Floating search bar in dark mode and concierge glass card.
- **Creative Button Hover** (`0 12px 28px -8px rgba(17, 17, 17, 0.3)`): Paired with `translateY(-2px)` on `.creative-btn:hover`.

### Named Rules
**The Hairline Dark Card Rule.** In dark mode, elevated cards (`#161618`) and nested containers (`#1E1E22`) must carry a `1px` `border-dark-outline-variant` (`#323238`) stroke to define boundaries against `#111111` ground without glowing shadows.

## Shapes

Corners step systematically by container scale, mixing sharp architectural rounding on cards/buttons with full stadium pills for navigation and metadata tags:

- `sm` (`8px`): Spec chips, filter pills inside rectangular tracks, and small control buttons.
- `md` (`12px`): Hero CTA buttons (`.creative-btn`), form inputs/selects, and card image frames.
- `lg` (`16px`): Liquid Glass search bar, `VehicleCard`, `PropertyCard`, and category bento cards.
- `xl` (`24px`): Reservation dialog (`ReservationModal`), concierge banner, and mobile frosted dropdown (`rounded-3xl`).
- `full` (`9999px`): Floating `Navbar` stadium pill, theme toggle capsule, category/filter pill bars, inline manifesto image pill, and card top-left delivery badges.

## Components

### Floating Glassmorphic Navbar (`Navbar.tsx`)
Apple-inspired stadium pill (`fixed top-6 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-4xl rounded-full backdrop-blur-xl`), tightening to `top-3.5` and `py-1.5` on scroll.
- **Anatomy**: Minimalist geometric `20px` emblem + `"NOMAD Motion"` wordmark, `1px` vertical divider (`h-5`), 5 route links (`Cars`, `Motos`, `Apartments`, `Villas`, `Contact`) with active center dot, recessed Sun/Moon theme capsule (`rounded-full p-1`), and high-contrast `"Book Now"` pill CTA.
- **Adaptive Contrast**: Translucent white glass (`bg-white/[0.12] border-white/25 text-white`) over `#hero-stage`; switches to `bg-white/80 border-black/10 text-[#111111]` with `#111111` CTA over light sections, or `bg-neutral-950/75 border-white/20 text-white` when `dark` mode is active.
- **Mobile (`< 768px`)**: Retains the stadium pill with logo, compact Sun/Moon toggle, and circular hamburger button toggling a `rounded-3xl` frosted dropdown.

### Creative Shimmer Button (`.creative-btn`)
Primary conversion trigger (`rounded-md`, `px-7 py-3.5` in hero / `px-6 py-3.5` in search bar) with a diagonal white shimmer sweep (`::after` translating `-110%` to `110%` over `0.6s`), `-2px` hover lift, and `scale(0.98)` active press.

### Liquid Glass Search Bar (`.liquid-glass`)
Translucent frosted 4-column bar (`Catégorie`, `Quartier`, `Dates`, `Rechercher`) with `backdrop-filter: blur(24px) saturate(180%)` and hairline vertical dividers (`lg:border-r`).

### Catalog Cards (`VehicleCard.tsx` & `PropertyCard.tsx`)
Equal-height flex cards (`rounded-lg p-gutter-md`) on `bg-light-surface-container-low` / `dark:bg-dark-surface` with `16/10` (vehicles) or `4/3` (stays) photography, top-left delivery/amenity pill, MAD headline price, attribute chip row, and footer with `EUR` conversion + `Réserver` pill button.

### Reservation Modal (`ReservationModal` in `SiteLayout.tsx`)
Centered `max-w-lg rounded-xl` dialog over `bg-dark-background/60 backdrop-blur-sm`, with `dark:bg-dark-surface` inputs, RAK/neighborhood pickup selector, and instant WhatsApp 15-minute confirmation state.

### Motion Grammar (`gsap` + `@gsap/react`)
All animations live inside `gsap.matchMedia()` checking `(prefers-reduced-motion: no-preference)`:
- Navbar entrance: `y: -16, autoAlpha: 0` → `y: 0, autoAlpha: 1` (`0.72s`, `power3.out`).
- Hero entrance: image scale settle (`1.14 → 1.05`), headline blur-lift (`blur(6px) → 0`), staggered subtitle/CTA/search bar, plus `TextPlugin` typing/erasing loop (`Range Rover.`, `Yamaha TMAX & R1.`, `Villa Palmeraie.`, `Marrakech.`).
- Scroll choreography: scrubbed hero image parallax (`yPercent: -4 → 9`), hero copy lift/fade, once-triggered numeric counters (`120+`, `85+`, `24/7`, `4.9`), and staggered category bento reveal.

## Do's and Don'ts

### Do:
- **Do** use `dark:text-dark-secondary` (`#FFB596`) wherever `text-terracotta` (`#924622`) appears on dark backgrounds.
- **Do** add `html.dark { color-scheme: dark; }` and dark styles on `<select>`, `<input>`, and `<textarea>` so native OS controls match the dark surface.
- **Do** wrap every GSAP animation in `gsap.matchMedia('(prefers-reduced-motion: no-preference)')` and pass `clearProps: 'transform,filter'` after entrance tweens so hover states remain responsive.
- **Do** preserve `id="hero-stage"` on landing hero sections so `Navbar.tsx` accurately switches between translucent dark-hero glass and scrolled light-surface glass.
- **Do** keep typed `<h1>` phrases on their own `whitespace-nowrap` line with reserved `min-h-[1.18em]` so text never wraps mid-word while typing.

### Don't:
- **Don't** apply `text-balance` to headings containing live typing animations (`TextPlugin`), as browsers reflow earlier words when characters are appended.
- **Don't** place bright white badges or high-opacity light pills directly on `dark:bg-dark-surface` cards without `dark:bg-dark-surface/90` and `dark:border-dark-outline-variant`.
- **Don't** animate `translate-x-1/2` directly on `Navbar`'s outer fixed positioning wrapper with GSAP `clearProps: 'transform'`; animate the inner pill ref instead.
- **Don't** leave `terracotta` (`#924622`) borders or text unadapted on `#111111` / `#161618` surfaces.
