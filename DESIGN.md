---
name: Game Rank
description: A collector's gallery for video games. The game art is the work; the interface is wall, brass and label.
colors:
  wall-night: "#15120F"
  face-night: "#1C1814"
  ink-night: "#EDE7DD"
  ink-2-night: "#AEA597"
  ink-3-night: "#968D80"
  rule-night: "#2F2923"
  rule-strong-night: "#776C5D"
  brass-night: "#C9A466"
  fillet-gap-night: "#0D0B09"
  danger-night: "#E8907F"
  wall-day: "#F4F2EE"
  face-day: "#FFFFFF"
  ink-day: "#1A1714"
  ink-2-day: "#544D45"
  ink-3-day: "#6B6359"
  rule-day: "#E3DED6"
  rule-strong-day: "#8A8276"
  brass-day: "#86662B"
  fillet-day: "#2A241E"
  fillet-gap-day: "#E4DED3"
  danger-day: "#A8352A"
  mat: "#ECE7DC"
  status-pending-day: "#3B5B92"
  status-playing-day: "#2E6A44"
  status-paused-day: "#875B12"
  status-completed-day: "#6A4899"
  status-pending-night: "#8FA8CF"
  status-playing-night: "#8DBB93"
  status-paused-night: "#D9AE62"
  status-completed-night: "#C2A8E0"
  metacritic-high: "#2F6B45"
  metacritic-mid: "#8A5D12"
  metacritic-low: "#A33A2E"
typography:
  display:
    fontFamily: "Gloock, Georgia, serif"
    fontSize: "clamp(2.75rem, 6vw, 5rem)"
    fontWeight: 400
    lineHeight: 0.95
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Gloock, Georgia, serif"
    fontSize: "clamp(2rem, 3.4vw, 3rem)"
    fontWeight: 400
    lineHeight: 1.05
  title:
    fontFamily: "Gloock, Georgia, serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.25
  body:
    fontFamily: "Hanken Grotesk Variable, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Hanken Grotesk Variable, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 600
    lineHeight: 1.3
  caption:
    fontFamily: "Hanken Grotesk Variable, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    letterSpacing: "0.08em"
rounded:
  frame: "2px"
  round: "50%"
spacing:
  gutter: "clamp(16px, 4vw, 48px)"
  shell: "1320px"
  touch: "44px"
  head: "72px"
components:
  button-solid:
    backgroundColor: "{colors.ink-night}"
    textColor: "{colors.wall-night}"
    rounded: "{rounded.frame}"
    height: "44px"
    padding: "0 20px"
  button-line:
    textColor: "{colors.ink-night}"
    rounded: "{rounded.frame}"
    height: "44px"
    padding: "0 20px"
  input-underline:
    textColor: "{colors.ink-night}"
    height: "44px"
  status-menu:
    backgroundColor: "{colors.face-night}"
    rounded: "{rounded.frame}"
    width: "248px"
    padding: "8px 0"
  toast:
    backgroundColor: "{colors.face-night}"
    textColor: "{colors.ink-night}"
    rounded: "{rounded.frame}"
  dialog:
    backgroundColor: "{colors.face-night}"
    rounded: "{rounded.frame}"
    padding: "28px"
    width: "440px"
---

# Design System: Game Rank

## Overview

**Creative North Star: "The Collector's Gallery"**

Game Rank is a private gallery that stays open after hours. Every game is a work hung on the wall: its cover, trailers and screenshots are the art and supply all the colour, and the interface is what a good gallery offers around a painting. That means a warm wall, a thin frame, a brass label and enough room to look. Two lightings share one building: the **night gallery** (dark, the default) and the **day gallery** (light). Both are full themes, not a dark mode bolted on.

The interface recedes so the art leads. Type sets the tone: Gloock, a high-contrast display serif used only at weight 400, for titles; Hanken Grotesk for everything a player reads or touches. Motion is slow and scrubbed to the scroll. Art is hung by enlarging it into its frame (game detail, the Home trailer wall), never by bouncing or flying in. The player's own layer (status, rating, favourites) is marked with pigment-toned status colours and brass, never with saturated UI colour.

Rejected directions: the earlier "collectible card" world (coloured card frames, Barlow Condensed), the indigo/Sora neumorphic shell before it, neon or esports aesthetics, glassmorphism, gradient text, and the radial spotlight glow used as decoration.

**Key Characteristics:**
- The art supplies the colour; the interface stays in ink, brass and wall tones.
- One display face (Gloock 400) against one text face (Hanken Grotesk).
- Hairline structure: 1px rules, thin floating frames, 2px corners everywhere.
- Scroll-scrubbed hanging motion with a complete static fallback for reduced motion.
- Status colours are pigments (muted indigo, moss, ochre, violet), never alarms.

## Colors

A warm, low-chroma building: near-black umber walls at night, bone-white walls by day, brass for anything that belongs to the player or deserves the eye.

### Primary
- **Brass** (#C9A466 night, #86662B day): the only accent. Active navigation underline, focus ring, favourite hearts, the frame fillet, rating stars. If brass appears more than a few times in a viewport, something else should be ink.

### Neutral
- **Wall** (#15120F night, #F4F2EE day): the page ground and the header.
- **Face** (#1C1814 night, #FFFFFF day): raised surfaces such as menus, toasts, dialogs and the detail action bar.
- **Ink** (#EDE7DD night, #1A1714 day): titles, body text, solid buttons.
- **Ink 2 / Ink 3** (#AEA597 / #968D80 night, #544D45 / #6B6359 day): secondary text and metadata. Both pass AA on wall and face.
- **Rule / Rule strong** (#2F2923 / #776C5D night, #E3DED6 / #8A8276 day): hairlines between rows and sections; strong rules for input underlines, outline buttons and table heads.
- **Mat** (#ECE7DC): the passe-partout tone, used for the 404 empty frame.

### Status pigments
- **Pending** (#3B5B92 day, #8FA8CF night), **Playing** (#2E6A44 / #8DBB93), **Paused** (#875B12 / #D9AE62), **Completed** (#6A4899 / #C2A8E0). Applied through the `.cw-frame--{status}` classes, which set `--gd-frame`. They colour status icons, the status label on a piece and the 2px marker of the active status option. They never fill a row, a card or a button.

### Named Rules
**The Art Pays for the Colour Rule.** No surface, button or banner introduces a hue that the art does not. The only chromatic UI colours are brass, the four status pigments, Metacritic scores and danger.

**The One Accent Rule.** Brass is the only accent. A second accent colour is a defect.

## Typography

**Display font:** Gloock (fallback Georgia, serif), weight 400 only. Its contrast does the work that weight would do elsewhere, so never fake a bold.
**Text font:** Hanken Grotesk Variable (fallback system-ui). It covers body, labels, buttons and data, with tabular lining numerals for counts and catalogue numbers.

### Hierarchy
- **Display** (Gloock 400, clamp(2.75rem, 6vw, 5rem), line-height 0.95, tracking -0.02em): one per page: Catalog, Trends, the game title, the gallery owner.
- **Headline** (Gloock 400, clamp(2rem, 3.4vw, 3rem)): section and room titles, optionally followed by a small superscript count.
- **Title** (Gloock 400, about 1.0625 to 1.25rem): piece names under a cover, toast titles, dialog titles (1.75rem).
- **Body** (Hanken 400, 1rem, line-height 1.5, measure up to about 66ch on the terms page): prose and descriptions.
- **Label** (Hanken 600, 0.8125 to 0.9375rem): buttons, metadata, table cells.
- **Caption** (Hanken 600, 0.75rem, uppercase, tracking 0.08em): menu captions such as "Status". Use it sparingly.

### Named Rules
**The No Obvious Words Rule.** If the layout already says it, the copy doesn't. Catalogue numbers ("02 ——— 06") replace "Screenshot 2 of 6"; a video with controls needs no "Trailer" label; scroll cues say "Scroll". Screen-reader text keeps the full wording.

## Layout

- **Shell:** content max-width 1320px, centred, with a fluid gutter of clamp(16px, 4vw, 48px).
- **Header:** sticky, 72px on desktop; on mobile, about 62px with a single row, or about 118px when search is open. Its live height is published as `--sh-head` on the root by a ResizeObserver, and every sticky bar, pinned stage and toast offsets from it.
- **Full-bleed stages:** the game detail "exposition" and the Home trailer wall pin a 100svh stage under the header and scrub the hang to the scroll.
- **Grids:** the catalogue grid runs at five columns on desktop and two on mobile; Trends shows four rooms in a 2×2 grid with a sticky index.
- **Breakpoints** (observed): 1100, 960/900, 860, 760 (mobile header), 640 (toasts move to the top, tables stack), 480, 380.
- **Touch targets:** at least 44px for every interactive control.

## Elevation & Depth

The wall is flat. Depth appears only where something is physically hung or temporarily raised.

### Shadow Vocabulary
- **Raise** (`0 24px 48px -12px rgba(0,0,0,0.7), 0 6px 12px rgba(0,0,0,0.4)` at night; `0 18px 40px -14px rgba(40,30,20,0.28), 0 4px 10px rgba(40,30,20,0.08)` by day): menus, toasts, dialogs, the detail bar.
- **Hang** (`0 32px 64px -20px rgba(0,0,0,0.7), 0 8px 16px rgba(0,0,0,0.3)`): framed art on the detail stage and the Home wall.

### Named Rules
**The Floating Frame Rule.** Framed art uses a thin floating frame: a 1px outer fillet (`--gd-fillet`), a 3–6px shadow gap (`--gd-fillet-gap`) and a 1px inner fillet (`--gd-fillet-inner`). No thick wood border or wide mat. On scroll the fillet fades in while the gap opens, so the art settles into the frame.

## Shapes

- **Corners:** 2px on everything rectangular (buttons, inputs, menus, toasts, dialogs, frames). Only avatars and round icon buttons use 50%.
- **Borders:** 1px rules. Inputs use only an underline (strong rule, ink on focus). Tabs and active navigation use a 2px brass underline.
- **Icons:** PrimeIcons line glyphs, plus a custom stroke set for the four statuses (`StatusIcon.vue`, 1.6px stroke on a 24 grid) drawn to match them.

## Components

**Header (`.sh-top`).** Wall background, 1px bottom rule, brand mark (symbol plus Gloock wordmark), text navigation with a brass underline for the active route, underline search field. On mobile, search folds behind a toggle (Escape closes it and returns focus), and the theme switch moves into the account menu.

**Buttons.** Solid (ink fill, wall text) for the primary action, line (1px strong rule, ink text, ink border on hover) for secondary actions. Both are 44px minimum height, 0 20px padding, 2px corners, label weight 600, scale 0.98 on press, 0.45 opacity when disabled. Form submits are 52px tall and full width.

**Inputs.** Underline only, 44px tall, 1rem text (prevents zoom on iOS), errors inline in danger colour with `aria-describedby`.

**Piece (`MiniCard`).** Cover art at 3:2, Gloock name, then a metadata line (year, Metacritic badge, status icon and label in the status pigment), plus heart and status actions. The status menu opens upward, or downward when the header or a sticky bar would cover it, and aligns left when right alignment would leave the viewport.

**Status menu.** Face background, 2px corners, raise shadow, 248px wide. Caption "Status", then four options, each with its status icon, label and one-line description. The active option shows a 2px pigment marker and a check. "Remove status" is set in danger below a rule. Keyboard: focus enters on the active option; arrows, Home and End move; Escape and Tab close and return focus to the trigger.

**Toasts.** Face background, 1px rule, raise shadow, Gloock title. Placed under the header (top on mobile) and announced from persistent screen-reader regions (status or alert), never from the visual stack. Hovering or focusing pauses them; errors last 8s, everything else 5s, with at most four visible.

**Dialogs.** Face background, 2px corners, 440px, Gloock title, Cancel focused first for destructive actions, focus returned to the trigger on close.

**Recommendations.** "For you" is the first tab of Discover on Home, selected by default and shown only when there are results; under each piece a caption line in ink 3 says which gallery game it resembles ("Like The Witcher 3: Wild Hunt", the name as a link). On game detail, "More like this" uses the DLC shelf layout with the two shared tags as metadata ("Open World · Dark Fantasy"). No match percentages or scores: the reason is the explanation.

**Loading screen (`components/Carga/PantallaCarga.vue`).** Opens as soon as the sign-in form is sent. Wall ground, the brand symbol at about 176px and the Gloock name, nothing else. A brass light travels along the rail toward the vanishing point and lights one frame at a time, near to far, about 0.5s each (1.5s cycle). The work is lowered from the rail into the first frame, its lower edge following the frame's perspective; while the credentials are checked it descends with time up to 70%, then in proportion to the data that has actually arrived for the destination view (`store/pantallaCarga.js` preloads it and the view collects it through `store/precarga.js` without repeating requests). It stays at least 3s and at most 15s, then the whole room lights up and the screen fades out over 0.52s. If the credentials are rejected (after the existing 2s anti-brute-force wait), the room plays the reverse walk: the light runs back along the rail in danger red, the frames flash red from far to near, the work turns red and retracts into the rail back to zero, the room dims and the empty canvas turns red (1.25s); the screen then fades back to the form with focus on the password and the inline error. With reduced motion the frames are static and only the work moves; a rejection turns the room red in place.

**Signature: the hang.** On game detail, the cover starts full-bleed and scales down into its floating frame as the user scrolls. A brass-lit wall label (plate) appears, then the exposition corridor scrolls trailers and screenshots horizontally, numbered as catalogue entries. The Home wall does the same with three trailers as a triptych. With reduced motion, everything renders in its final hung state.

## Brand Mark

**"Pasillo con raíl" (corridor with rail).** The room seen from its entrance: three frames receding toward a vanishing point under the rail the works hang from. Only the first frame holds a work, filled in brass; the rail is a thin wedge that ends in a point, so the gallery reads as continuing. The wordmark is "Game Rank" in Gloock 400, converted to paths.

- **Colour:** two-tone by default (structure in ink, work in brass), with night and day versions. One-ink black, reversed white and brass versions exist for when colour is unavailable; the reversed version is never the day file on a dark ground.
- **Files:** `frontend/src/assets/brand/` holds the symbol (day, night, black, white, brass), the small cut, horizontal and stacked lockups (day, night) and the app icon. The shell uses `components/Brand/BrandMark.vue` (inline SVG, frames in `currentColor`, work in `--gd-brass`); the header hides the wordmark text at 480px and below.
- **Small sizes:** below 24px use the small cut, which keeps two frames and the rail with heavier strokes. Minimum heights: horizontal lockup 22px, symbol 24px, small cut 16px.
- **Clear space:** the width of the first frame on every side.
- **Never:** stretch, rotate, mirror (the corridor recedes to the right), recolour, or add shadows and effects.

## Do's and Don'ts

### Do:
- **Do** let the art carry the colour and keep the UI in wall, ink and brass.
- **Do** use Gloock only at weight 400 and only for display, headline and title roles.
- **Do** use 1px rules, 2px corners and the floating frame (1px fillet, 3–6px gap, 1px inner fillet) for framed art.
- **Do** offset every sticky or pinned element from `--sh-head`, never from a hard-coded header height.
- **Do** ship every scroll animation with a complete static state under `prefers-reduced-motion: reduce`.
- **Do** keep RAWG attribution visible wherever RAWG data is the surface.
- **Do** use catalogue numerals (tabular, zero-padded) instead of explanatory labels when the layout makes the meaning clear.

### Don't:
- **Don't** fill rows, cards or buttons with status colour; status lives in icons, labels and the 2px marker.
- **Don't** reintroduce thick wood frames, wide mats, rounded cards (8–12px radius) or pill buttons.
- **Don't** use radial spotlight glows, gradient text, glassmorphism or neon as decoration.
- **Don't** add a second accent colour next to brass.
- **Don't** write copy that repeats what the interface already shows.
