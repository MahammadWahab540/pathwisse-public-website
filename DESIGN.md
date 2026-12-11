# Pathwisse public website design system

## Authority and scope
The official Pathwisse logo anchors the visual identity across `src/home.html`, `public/home.css`, `public/home.js`, `public/site.css`, `src/render.mjs`, and `src/preview-data.mjs`. All design tokens are centralised in `public/tokens.css`. Component architecture, typography, layouts, tactile interactions, and visual hierarchy are preserved and refined for causal clarity.

## Tokens
| Category | Token | Value | Purpose |
|---|---|---|---|
| Colour | `--navy` / `--ink` | `#132B4F` | Deep Navy — primary copy, headings, authority, dark CTAs |
| Colour | `--blue` | `#2652D5` | Cobalt Blue — primary actions, active states, links |
| Colour | `--blue-shadow` | `#1A3BA3` | Tactile CTA depth |
| Colour | `--blue-ink` | `#FAF9F5` | High-contrast label on Cobalt Blue (6.38:1 WCAG AA) |
| Colour | `--teal` | `#16856B` | Emerald Teal — verified proof, growth & recovery states |
| Colour | `--amber` | `#E8A13A` | Golden Amber — achievements, highlights, logo destination dot |
| Colour | `--amber-ink` | `#132B4F` | High-contrast label on Golden Amber (6.25:1 WCAG AA) |
| Surface | `--paper` | `#FAF9F5` | Warm Canvas — main background |
| Surface | `--panel` | `#FFFFFF` | Elevated cards and interactive surfaces |
| Surface | `--ice` | `#EDF2FC` | Ice Blue — soft wash, hover states, diagram tint |
| Surface | `--soft-amber` | `#FDF3E2` | Soft Amber — achievement and highlight surface tint |
| Text/Border | `--muted` | `#4C5A70` | Secondary slate copy (6.6:1 on Warm Canvas) |
| Text/Border | `--line` / `--line-strong` | `#DCE2EC` / `#B8C5D8` | Subtle and interactive borders |
| Focus | `--focus` | `#2652D5` | Visible 2px keyboard focus ring (`3px`–`4px` offset) |
| Radii | `--radius-sm`..`--radius-pill` | `8px`..`999px` | Consistent rounding across controls, cards, and containers |
| Layout | `--container-max` / `--nav-max` | `1190px` / `1440px` | Content and header max widths; breakpoints `1050px`, `850px`, `760px`, `520px` |
| Motion | `--dur-fast` / `--dur-base` / `--dur-slow` | `180ms` / `240ms` / `480ms` | Causal state transitions with `cubic-bezier(.23,1,.32,1)` |
| Header | `--header-max-width` / `--header-height` | `1200px` / `56px` | Floating capsule (`top: 24px`, `margin-x: 24px`, `radius: 999px`) |
| Header | `--header-pad-left` / `--header-pad-right` | `32px` / `8px` | Asymmetric capsule padding |
| Header | `--header-logo-size` / `--header-logo-gap` | `22px` / `36px` | Logo mark and logo-to-nav spacing |
| Header | `--header-nav-gap` / `--header-nav-size` | `24px` / `15px` | Nav item spacing and medium (`500`) type |
| Header | `--header-cta-height` / `--header-cta-pad-x` | `36px` / `16px` | Pill CTAs (`14px`, `10px` gap) |
| Header | `--header-border` / `--header-shadow` | `#E7E7E7` / `0 8px 24px rgba(0,0,0,.035)` | Translucent `rgba(255,255,255,.86)` + `blur(12px)` |

Type: Inter with Arial fallback (`--font-sans`); Georgia/Times serif micro-labels (`--font-serif`); system monospace (`--font-mono`) for technical labels, estimates and data. Headline scale `40–81px`, compact negative tracking (`-.069em`), strong hierarchy.

## Brand Assets
Optimised, transparent-background SVG logo variants live in `public/brand/` and `public/favicon.svg`:
- `pathwisse-mark-{light,dark,mono}.svg`
- `pathwisse-logo-{light,dark,mono}.svg`
- `pathwisse-lockup-{light,dark,mono}.svg`
- `favicon.svg` (adaptive light/dark via `prefers-color-scheme`)

## The Architecture of Human Potential (Hero Illustration System)
- **Composition:** Editorial two-column open-canvas hero (`45fr / 55fr` desktop, stacked on `<=1050px`). Left column presents `BUILDING HUMAN INFRASTRUCTURE`, headline, description, and primary/exploratory CTAs. Right column renders `#potentialArch` (`viewBox="0 0 640 460"`) with zero enclosing card or browser frame.
- **Semantic Geometry:** 30° isometric projection anchored by a persistent faceted central human-entity prism (`#133263` / `#2957DC`) on a stepped plinth (`#EDF3FF` / `#B8C8E4`). Five continuous additive layers (`01 Potential` → `02 Discovery` → `03 Development` → `04 Experience` → `05 Transformation`) reveal branching pathways, structural capability tiers, functional bridges with travelling pulses, and Warm Amber (`#FEA63F`) milestone beacons.
- **Motion Principles:** ~16s initial sequence (`3.2s` per stage) using `cubic-bezier(.23,1,.32,1)` transitions and subtle ambient beacon/bridge pulses. Includes keyboard-navigable stage controls (`ArrowLeft`/`ArrowRight`/`Home`/`End`), Pause/Play toggle, and `prefers-reduced-motion: reduce` immediate completion.

## Three-Level Design Reasoning (L1 / L2 / L3)
1. **Editorial Hero & Open-Canvas Illustration:**
   - *L1 (Perceptual):* Generous negative space and a 45/55 asymmetric split balance authoritative typography with a live, evolving isometric structure.
   - *L2 (Cognitive):* One persistent central entity evolving across five continuous stages communicates human transformation (potential → direction → capability → experience → opportunity) without cognitive clutter.
   - *L3 (Behavioural):* Hypothesis — visitors grasp Pathwisse's core thesis before scrolling into the interactive workspace.
2. **Unified Role State & Explanatory Feedback:**
   - *L1 (Perceptual):* Selecting a role in the workspace toolbar updates Roadmap, Simulation, Project Brief, and Community feed simultaneously with consistent accent states.
   - *L2 (Cognitive):* Pace fader changes dynamically recalculate target milestone weeks (`Wk 1..N`), and quiz distractors explain *why* an option is flawed, reinforcing mental models rather than trial-and-error guessing.
   - *L3 (Behavioural):* Hypothesis — immediate, causal feedback deepens engagement across tabs and clarifies what to learn next.

## Accessibility & Verification
- WCAG 2.2 AA contrast validated across Deep Navy, Royal Blue, Warm Amber (paired with Deep Navy text), and cool neutral surfaces.
- Illustrative demonstration data is explicitly labelled as preview/illustrative and separated from verified platform capabilities.
- Reduced-motion (`prefers-reduced-motion: reduce`) disables non-essential transitions and decorative glyph trails.

## Shared editorial header
Brilliant-inspired visual restraint and tactile feedback, not a CSS clone. Exact reference styling has not been measured. All public pages share the same navigation renderer, header.css and header.js. Desktop height 76px, compact height 68px, maximum container 1280px, mobile breakpoint 1000px, 44px minimum primary controls. Warm canvas, navy text, cobalt CTA with 3px depth and outlined login. Native disclosure buttons and links, Tab order, Escape focus restoration, inline mobile accordion, sticky scroll state, reduced motion. Featured FDE and System Design link to existing homepage program sections; no availability or authentication changes.
