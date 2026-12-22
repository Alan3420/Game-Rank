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

Game Rank is a collector's gallery that stays open after hours. Every game is a work hung on the wall: its cover, trailers and screenshots are the art and supply all the colour, and the interface is what a good gallery offers around a painting. That means a warm wall, a thin frame, a brass label and enough room to look. Two lightings share one building: the **night gallery** (dark, the default) and the **day gallery** (light). Both are full themes, not a dark mode bolted on.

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
- **Mat** (#ECE7DC): the passe-partout tone, used for the empty frame (`CardWorld/MarcoVacio.vue`) on the 404 page and in an empty catalog.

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
- **Body** (Hanken 400, 1rem, line-height 1.5, measure up to about 66ch on the terms and privacy pages): prose and descriptions.
- **Label** (Hanken 600, 0.8125 to 0.9375rem): buttons, metadata, table cells.
- **Caption** (Hanken 600, 0.75rem, uppercase, tracking 0.08em): menu captions such as "Status". Use it sparingly.

### Named Rules
**The No Obvious Words Rule.** If the layout already says it, the copy doesn't. Catalogue numbers ("02 ——— 06") replace "Screenshot 2 of 6"; a video with controls needs no "Trailer" label; scroll cues say "Scroll". Screen-reader text keeps the full wording.

## Layout

- **Shell:** content max-width 1320px, centred, with a fluid gutter of clamp(16px, 4vw, 48px).
- **Header:** sticky, 72px on desktop; on mobile, about 62px with a single row, also when search is open, because the search drops over the page. Its live height is published as `--sh-head` on the root by a ResizeObserver, and every sticky bar, pinned stage and toast offsets from it.
- **Full-bleed stages:** the game detail "exposition" and the Home trailer wall pin a 100svh stage under the header and scrub the hang to the scroll.
- **Grids:** the catalogue grid runs at five columns on desktop and two on mobile; Trends shows four rooms in a 2×2 grid with a sticky index.
- **Breakpoints** (observed): 1100, 1000 (Puzzle link to the account menu), 960/920/900, 860, 760 (mobile header), 640 (toasts move to the top, tables stack), 480, 430 (compact header links), 380, 340.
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

**Header (`.sh-top`).** Wall background, 1px bottom rule, brand mark (symbol plus Gloock wordmark), text navigation with a brass underline for the active route, underline search field. On mobile, search folds behind a toggle and drops from the header's lower edge over the page without pushing it: the strip unclips downwards (`--gd-t-menu`, `--gd-ease`), the field follows 40ms later from 6px above, and closing takes `--gd-t-salida`. The magnifier turns into the cross in the same spot. It can be closed halfway through opening; Escape closes it and returns focus to the toggle, and tapping outside folds it. That tap only folds it: whatever was under the finger on the page is neither pressed nor focused (the click that follows is swallowed until the finger lifts), while the rest of the header keeps responding. With reduced motion it appears and disappears without moving. The theme switch moves into the account menu.

**Suggestions while typing (`components/Buscador/`).** The header search, the comparator and the puzzle share `useSugerencias.js` and `ListaSugerencias.vue`, a combobox list (ARIA 1.2) with up to 20 games. It fetches 40 results and orders them itself, because RAWG's text ranking puts fan games first: how many people own the game (`added`, or rating and Metacritic when missing) plus a bonus when the name holds every typed word or matches exactly. It asks 240ms after the last key, from two letters on, remembers what it already asked (deleting letters does not ask again) and drops late answers. The panel enters with a fade and 6px drop (220ms, `--gd-ease`); in the phone search strip it unrolls in height (280ms) as part of the strip. Rows of the first batch enter staggered 32ms apart (capped at the eighth); later batches keep the rows that stay, fade out the ones that leave and move the rest. The panel's height follows its content (260ms). A brass wash with a 2px brass edge slides to the active row (mouse or arrows), and the typed text is underlined in brass inside each name, ignoring case and accents. Names wrap to two lines. It scrolls inside itself (`overscroll-behavior: contain`) with "See all results" pinned at the bottom. In the header, Enter with nothing chosen still searches the catalog; in the comparator and puzzle the first row is preselected. Escape closes only the list. A brass glint crosses the field's underline while asking. The floating panel is at least 440px (header) or 380px (comparator), shifted to stay on screen. With reduced motion rows only fade.

**Touch targets (`styles/tactil.css` and `pointer: coarse` blocks).** With a coarse pointer every text field is at least 16px, because iPhone Safari zooms the page below that. Card heart and status buttons are 40×44, the view switch, list-row buttons, game links and "Read more" 44px, page numbers 44px tall (40px wide or less, so they stay in one row) and footer links 40px. Where growing the control would move things (header brand mark, credit names, the comparator swap button, the names on the home screens) an invisible `::after` widens the area instead. Both search fields set `enterkeyhint="search"`. Nothing changes with a mouse.

**Typing never moves the page (`utils/quietoAlEscribir.js`).** Chrome and Safari scroll the page on every key when the field sits in a sticky header. On phones the search strip is `position: fixed`, and every `beforeinput` restores the scroll position for 150ms, released at once if the user uses the wheel or touches the screen. Note for tests: Playwright's `click()` and `tap()` scroll "into view" first and move the page with a sticky header; click by coordinates. Signed in, the header drops the wordmark text at 920px and below and moves "Puzzle" into the account menu at 1000px and below, so the search field keeps at least about 180px in Spanish, whose links are roughly 40px wider. At 430px and below the links tighten (13px text, 3px padding) and at 340px (12px, 2px), so the three links and the two buttons stay in one row down to 320px in both languages.

**Buttons.** Solid (ink fill, wall text) for the primary action, line (1px strong rule, ink text, ink border on hover) for secondary actions. Both are 44px minimum height, 0 20px padding, 2px corners, label weight 600, scale 0.98 on press, 0.45 opacity when disabled. Form submits are 52px tall and full width.

**Inputs.** Underline only, 44px tall, 1rem text (prevents zoom on iOS), errors inline in danger colour with `aria-describedby`.

**Piece (`MiniCard`).** Cover art at 3:2, Gloock name, then a metadata line (year, Metacritic badge, status icon and label in the status pigment), plus heart and status actions. The status menu opens upward, or downward when the header or a sticky bar would cover it, and aligns left when right alignment would leave the viewport.

**Status menu.** Face background, 2px corners, raise shadow, 248px wide. Caption "Status", then four options, each with its status icon, label and one-line description. The active option shows a 2px pigment marker and a check. "Remove status" is set in danger below a rule. Keyboard: focus enters on the active option; arrows, Home and End move; Escape and Tab close and return focus to the trigger.

**Moderation (`Admin/`, `utils/borrarFila.js`).** A deleted comment or user fades in `--gd-t-salida`, then its gap closes as the rows below slide up (`--gd-t-capa`, `--gd-ease`); only rows on screen move. Filtering the table stays instant. With reduced motion the row goes at once. Focus never falls to the page: it moves to the delete button of the next row (the previous one if it was the last), or to the search field when no row is left, so moderating can go on from the keyboard.

**Toasts.** Face background, 1px rule, raise shadow, Gloock title. Placed under the header (top on mobile) and announced from persistent screen-reader regions (status or alert), never from the visual stack. Hovering or focusing pauses them; errors last 8s, everything else 5s, with at most four visible. With a finger a toast can be swiped away to either side (`utils/deslizarAviso.js`): it follows 1:1, stays opaque for the first fifth of its width and then fades, and on release it goes when it has travelled more than a third or was flicked; otherwise it springs back (380ms, `CAJON`). Touching it while it springs back stops it under the finger. Its timer stops while it is held. Vertical drags stay scroll and the mouse never drags it.

**Dialogs.** Face background, 2px corners, 440px, Gloock title, Cancel focused first for destructive actions, focus returned to the trigger on close.

**Recommendations.** "For you" is the first tab of Discover on Home, selected by default and shown only when there are results; under each piece a caption line in ink 3 says which gallery game it resembles ("Like The Witcher 3: Wild Hunt", the name as a link). On game detail, "More like this" uses the DLC shelf layout with the two shared tags as metadata ("Open World · Dark Fantasy"). No match percentages or scores: the reason is the explanation.

**Form errors (`LoginRegister/style_auth.css`).** An error never pushes the form down in one jump. A field hint that appears grows from nothing, its grid gap included, while the text drops 4px into place (`--gd-t-estado`); hints that already held helper text only change colour. The server alert opens its own space above the button and then lights up (`--gd-t-capa`); after a rejected sign-in it waits until the loading screen has half faded (260ms), so it opens in view. Without `interpolate-size` (Firefox, Safari) the space opens at once and the text still fades in. With reduced motion everything appears at once. Errors that clear disappear at once.

**Loading screen (`components/Carga/PantallaCarga.vue`).** Opens as soon as the sign-in form is sent. Wall ground, the brand symbol at about 176px and the Gloock name, nothing else. A brass light travels along the rail toward the vanishing point and lights one frame at a time, near to far, about 0.5s each (1.5s cycle). The work is lowered from the rail into the first frame, its lower edge following the frame's perspective; while the credentials are checked it descends with time up to 70%, then in proportion to the data that has actually arrived for the destination view (`store/pantallaCarga.js` preloads it and the view collects it through `store/precarga.js` without repeating requests). It stays at least 3s and at most 15s, then the whole room lights up and the screen fades out over 0.52s. If the credentials are rejected (after the existing 2s anti-brute-force wait), the room plays the reverse walk: the light runs back along the rail in danger red, the frames flash red from far to near, the work turns red and retracts into the rail back to zero, the room dims and the empty canvas turns red (1.25s); the screen then fades back to the form with focus on the password and the inline error. With reduced motion the frames are static and only the work moves; a rejection turns the room red in place.

**Account created (`components/LoginRegister/RegistroCompletado.vue`, `store/registroCompletado.js`).** Replaces the old success toast after sign-up. It uses the same wall ground as the loading screen. A brass ring draws itself (0.8s), fills with a small overshoot, and then a check is traced in ground colour across it. Two brass light waves spread out as it closes. Then the text rises in sequence: the "Account created" kicker, "Your gallery is open." in Gloock, "Signed up as {email}." and a "Continue to sign in" button, which takes focus. A 160px brass line fills over the remaining time, and at 4.2s the screen moves on to sign-in by itself. The overlay is mounted in App, so the login is already in place underneath when it fades out (0.42s). The login arrives with the email filled in and focus on the password. With reduced motion the check is shown already drawn and only the line moves.

**Opening screen (`index.html` `#apertura`, `apertura/apertura.js`).** Plays once per browser session, the first time the site is entered, on any route. It lives in the HTML so it paints with the first frame, before the app bundle arrives; its colours repeat the `--gd-*` tokens inline. It is a different screen from the sign-in loader: same symbol, but staged in three acts. A warm wall light (`--gd-wall-light`) fades in from the ceiling with slow dust motes and a fine grain. I: the rail and the three frames are drawn as brass pen lines, near to far. II: each frame's light switches on with a short flicker and the lines dissolve into the solid ink frames. III: a brass skirting line draws out from the centre and the Gloock name rises letter by letter from it (outlined glyph paths, 55ms stagger). While the first view loads, a brass light travels the rail and a gilded glint crosses the frames every 3.2s, and the work is lowered into the first frame in proportion to what the view has actually requested (API calls through `services/api.js`, fonts, and the Home's visible trailers being ready to play). Minimum 3s, maximum 12s. Exit: the room stays lit, the work dissolves and the page appears through the first frame (the Home trailer is already playing inside it), then the camera moves into that frame on a logarithmic zoom (1.05s) until the frame contains the viewport. Esc skips to a fade. With reduced motion the symbol and name are static, the minimum is 1.2s and the screen fades out. If the app never starts, the screen hides itself after 25s.

**Game label and "Among players" (game detail).** The label card adds, from RAWG: Metacritic by platform in a line under the scores (only platforms the game is actually on; RAWG mixes in scores from same-named games), publishers when they differ from the studio, the ESRB age rating, up to three alternative titles, and text links to the official site and the subreddit (through the same leaving-the-site notice as the stores). Below it, the "Among players" room: three panels split by hairline rules, each stating its figure as a Gloock sentence and drawing it as a 10px segmented bar with 2px ground gaps. The verdict uses brass, a brass-to-ground mix, ink-3 and danger for exceptional, recommended, meh and skip. What players do reuses the status pigments and icons (completed, playing, pending) plus ink-3 for dropped, with the finish rate as its headline. Playtime is a measuring rule from 0 to 100+ h with a brass marker and a human-scale note (evenings of two hours). Bars grow from the left when the room enters the viewport (1.1s expo out, 90ms stagger). Below the panels, PC requirements open in a native disclosure with Minimum and Recommended columns. Panels are hidden when RAWG has too few ratings (under 10) or players (under 20), or no playtime.

**The series as a collection (game detail).** The saga room replaces the old row of mini cards. Entries are in release order, with the current game inserted at its date; RAWG's spin-offs and unreleased entries stay, but anything without a date, announced (`tba`) or dated in the future is set apart as "not out yet". The headline is a Gloock sentence about the visitor's own collection ("3 of 7 in your gallery.", "None of the 4 in your gallery yet.", "The whole series is in your gallery."), with a tally of 3px ticks painted in each owned entry's status pigment (brass when it has no status) and ground for the missing ones. Under it, "Next in order" links the first released entry the visitor does not own. The entries hang on a horizontal brass rail, each with its year above and a knot and short wire down to its frame; the frames swing into place when the room appears (0.35s + 60ms stagger). Missing entries are grayscale behind a dashed hairline and regain colour on hover; the current game has a brass outline and "You're here". Released entries not in the gallery have an "Add" button; removal stays on that game's own page. The wall scrolls with scroll-snap and edge fades, opens centred on the current game, and has round previous/next buttons on fine pointers. Owned states come from a single favorites request. With reduced motion the frames are static.

**Author retrospectives (`/studio/:id`, `/publisher/:id`, `/creator/:id`, `components/Autor/Retrospectiva.vue`).** Studio, publisher and credit names on the game label are quiet links (ink with a rule-strong underline that turns brass on hover) to a retrospective of that author's work. The header is an exhibition banner: a brass small-caps kicker (Studio, Publisher, or the creator's positions), the name in Gloock at up to 7.5rem rising from a clip, the active years as brass Gloock numerals ("2007–2026"), and three facts split by hairlines (works on view of the RAWG total, Metacritic average and across how many, how many are in the visitor's gallery). The author's RAWG background sits behind at 9% opacity, greyed and blurred. Creators get a portrait hung in a brass-edged mat that settles into place. Below, the about text (clamped to eight lines) sits beside "Best known for": one large frame when the highest-rated and most-collected work are the same, two when not. "The career" is a strip of 14px brass bars, one column per year with dots for idle years, decade ticks, a tooltip listing that year's works, and a click that scrolls to the year and lights its works for 1.8s; when a column is narrower than 24px the strip becomes a static drawing. "The works" is a continuous wall in release order: each piece carries its year in Gloock over a hairline (brass-led and in ink for the first work of a year, ink-3 for repeats), owned works take their status pigment on the frame, and the best-known pieces wear a small brass badge. Upcoming works and the entries set aside as extras (bundles, goodies, soundtracks, and older releases with under 0.5% of the author's most-collected work) close the page in a list and a native disclosure. Large publishers show their 40 most collected works, and the page says so.

**Side by side (`/compare?a=ID&b=ID`, `components/Comparador/`).** A comparator for two games, reached from a Compare button in the game page's floating bar (icon only on phones). The pair lives in the URL, so it can be shared and reloaded. Two works hang in brass-edged frames, settling in with a slight swing, either side of a hairline axis carrying an italic brass Gloock "&" and a round swap button. Swapping slides the frames past each other before the URL changes. An empty side is a dashed frame ("Hang a game beside it") over a search combobox (ARIA 1.2: arrows, Enter, Esc; 280ms debounce; thumbnails and years). Below it, "Try it against" offers four of the other game's "More like this" picks. With both sides hung:
- "The short version": up to four numbered Gloock sentences, written by rules rather than templates. Critics before players, then finishing, length, what they share and the years between them; each one appears only when the difference is meaningful (3 Metacritic points, 8 points of finish rate, 1.5× playtime, 2 years).
- "In numbers": mirrored rows that grow outwards from a centred label. The value is in Gloock at each edge and the 8px bars grow on entry. The higher figure is brass and in ink, the lower rule-strong and in ink-2. Playtime and players tracked are ink-3 with no verdict.
- "In detail": a real table with column headers for release date, studio, publisher, genres, platforms and age rating. What both share is tinted brass, with a visually hidden "(both)" for screen readers.
The comparator needs no endpoint of its own: it reads the two game pages plus the Game Rank review average, and caches by id so swapping fetches nothing.

**On this day (Home, `Home/SalaTalDia.vue`).** A room in the signed-in Home, before Trending, showing games released on the same day in other years. A single RAWG request carries one single-day range per year since 1972 (only leap years for 29 February). The date comes from the browser so "today" matches the player's time zone. On the left, a desk-calendar leaf: brass month band, the day in Gloock at up to 7rem, "Today" or the weekday, and two hairline leaves peeking out beneath. Moving forward tears the leaf off upwards (rotateX about its top edge); moving back drops it into place. With reduced motion it fades instead. Beside the leaf hangs the featured work in a brass-edged frame, with a brass line in words ("Ten years ago today") and how many games RAWG lists for that date. The featured work prefers round anniversaries (decades before half-decades) when the game is at least a quarter as collected as the day's best known; otherwise it is the most collected. Below, a three-column list runs from oldest to newest: the year in brass Gloock, a thumbnail, the name, "N years ago" and Metacritic. Each year shows its most collected game, and obscure entries (under 15 RAWG players) are dropped when enough remain. Arrow buttons browse other days with a "Back to today" link, a polite live region announces the day, and answers are cached per day.

**Name the work (`/guess`, `components/Adivina/`).** A daily puzzle: identify a well-known game from a detail of one of its screenshots. Every player gets the same game on the same date. The server picks it with a seeded hash from RAWG's five most collected pages, skips games without two screenshots distinct from the cover, and never sends the answer until the game ends. The canvas is a brass-edged frame (3:2) with the screenshot scaled around a seeded focus point: 5×, 4×, 3×, 2.2×, 1.5×, then full view. It starts slightly blurred and steps back 1200ms with each wrong guess. Under it, a wall plaque reads "Untitled" in italic Gloock with the current zoom, then the name and year at the end, while a brass glint sweeps the glass. Beside it: six attempt pips (brass correct, danger wrong, grey passed), the search combobox shared with Side by side, "Pass and see a clue" and "Give up". Clues open one per wrong guess: year, genres, platform count, studio, and then a second screenshot hung below the canvas. The guesses are listed under the canvas, in its column. Each guess shows chips comparing it with the answer (older, newer or same year; shared genres; same studio), and matches take a brass fill. At the end, the result line ("Named in 3." / "It was …") links to the game, followed by the player's record (played, win %, streak, best streak), a distribution of wins by guess, a countdown to local midnight and a "Copy result" button. A win is the one place the puzzle leaves brass for green (local tokens, #2F6B45 by day and #86C99C by night). The room takes a brief green wash from the top, a ring pulses off the frame, and paper confetti (canvas; greens, brass and ivory, each piece flipping as it falls) rains for about four seconds. After 1.35s, once the canvas has stepped back to full view, a summary opens in a native modal dialog: a white mat with a green hairline, a green rule drawn across the top, "Named in N.", the cover and name, then the trail of guesses one by one (red ring for wrong, grey for passed), ending in the correct one, which a green fill sweeps in behind before its check mark stamps in. It closes with the X, Esc or a click on the backdrop. It enters rising, scaling up and slightly rotated over 820ms and leaves sinking and fading in 320ms, then focus returns to the result line. A loss, whether out of guesses or after "Give up", has its own sequence. The room lights dim with a vignette, the frame gives a short shake and its outline turns red, and the canvas returns from grey to full colour as it steps back to the full view. At 1.7s the same dialog opens with the house red as its accent, dropping in from above instead of rising. It reads "Not this time." (with "Unsolved" or "Given up" in the kicker), lists the misses, and reveals the answer last, with the cover uncovered from top to bottom. The footer reads "Streak reset". On phones the dialog keeps only the names of the misses, because their chips are already on the page, so it fits without scrolling. Games already guessed no longer appear in the search. If the answer cannot be fetched after the last guess, a visible notice appears with a "Reveal the answer" button. With reduced motion there is no confetti, dimming or shake, and the dialog only fades. Each move is validated and saved on the server (`puzzle_plays`), so the game, record and streak follow the player across devices and cannot be edited locally; the sixth miss returns the answer in the same response. Once the game ends the record also shows the day's anonymous totals ("Today on Game Rank: 40 players, 65% named it") when at least two players have finished. On phones the panel dissolves around the canvas so the image sits right after the title, and the field is not autofocused, because the keyboard would cover it. A Home band after On this day (`Home/BannerReto.vue`) shows the puzzle number, a heavily zoomed thumbnail and the day's state ("Play", "Continue", "Your result"); it is also linked as "Puzzle" in the header nav (moved into the account menu as "Daily puzzle" at 1000px and below, so the search field keeps its room) and as "Daily puzzle" in the footer.

**Signature: the hang.** On game detail, the cover starts full-bleed and scales down into its floating frame as the user scrolls. A brass-lit wall label (plate) appears, then the exposition corridor scrolls trailers and screenshots horizontally, numbered as catalogue entries. The Home wall does the same with three trailers as a triptych. With reduced motion, everything renders in its final hung state.

**The work travels (`utils/viajeObra.js`, `styles/viaje.css`).** Opening a game never cuts: the cover you press leaves its place on the wall and grows into the game page (560ms, slow in, slower out), the rest of the wall fades in 180ms, and the title and its shade arrive once the work is hung. Going back to the catalog reverses it, and the work lands in its own gap: the catalog keeps its last page in memory (`utils/recuerdoCatalogo.js`), so filters, page and scroll are where they were. Only the image travels; its frame and shadow stay on the wall. The game page hangs the thumbnail straight away and swaps it for the full image when both have arrived, instead of showing a skeleton. Any link with a cover opts in with `v-obra="game"`. The page can be scrolled or left mid-flight. Without View Transitions, with reduced motion, or when the browser already animates its own back gesture, the page changes at once.

**Covers develop as they arrive (`components/Image/GameImage.vue`).** A cover that comes from the network fades in over 240ms (`ease-out`) instead of appearing in one jump. Nothing is hidden beforehand: until the image arrives there is nothing to see, so the fade starts from zero in the very load event. A cover that arrives within 120ms of being asked for, which is a cached one, also lazy ones when returning to a page, simply appears, so going back never flickers. Eager images (the main picture of each view) never fade, and nothing fades while a cover is travelling. It runs through WAAPI, so it never competes with a view's own classes, transitions or animations. With reduced motion covers appear at once. Measured while scrolling the catalogue and Home with an empty cache, it adds no long frames.

**A work gives under the finger (`utils/pulsar.js`).** On touch, every work that carries `v-obra` (catalogue, Home rows, Trends, shelves, a player's wall, On this day) gives to 98.5% when the finger rests on it for 70ms (120ms down, 160ms back, `--gd-ease`), always from its centre. The delay is what keeps scrolling still: if the finger starts a scroll, the browser cancels the pointer first and the work never moves. A quick tap opens the game without it; a long press or sliding off brings it back. It runs on `scale` through WAAPI, so it never overrides a view's own transitions or transforms. Mouse and keyboard are unchanged, and with reduced motion it does not move.

**Adding a game hangs it (`utils/colgar.js`, `styles/colgar.css`).** Pressing the heart lifts the work 5px and a brass line starts from a nail at the top centre. It waits there until the server confirms; then it runs down both sides, closes at the bottom (660ms), and the work settles with a small damped swing while the wall light passes over it. Then the frame fades: it belongs to the gesture, not to the piece. If the request fails, the line goes back to the nail. Removing a game runs the line backwards. Changing a status redraws the frame in that status pigment, without the swing. On the game page the same line runs around the button, which is in view at any scroll position. Mark any artwork with `v-cuelga="id"`; the favourites service triggers the phases. Large works swing fewer degrees. Containers that clip set `--cuelga-separa: 0px`. Nothing moves with reduced motion.

**Moving rooms (`utils/mudanza.js`).** In the player's gallery each status is a room, so changing it moves the work: it lifts off its place and flies to the new one (560 to 980ms by distance, same curve as the travelling cover), its label appears once it hangs, and then the frame draws in the new pigment. The works around it slide to close or open the gap. When the room is out of view the work shrinks into the sticky room index instead; on phones, where the index does not stick, it leaves towards its room. The room's count beats once on arrival. The flight belongs to the new piece, so scrolling mid-way never detaches it.

**Rating in brass (`utils/estrellas.js`).** Hovering only hints at the rating (brass at 60%); pressing lights the stars one after another, 65ms apart, each passing through ink before settling in brass. The fifth throws a short burst of ten hairline rays. Lowering the rating puts them out from the last one back. A published review enters the list as a label: a brass line draws across the top and fades, the text settles under it, and its star lands last. The other reviews slide down to make room. Pressing edit on your review takes you to the form: if the form is off screen (on phones it sits above the list) the page scrolls to it, focus moves to the text with the cursor at the end, a brass line around the form rises and fades (900ms, `--gd-ease-luz`) and the review being edited drops to half opacity until the edit ends. With reduced motion the page jumps there with no line.

**Trends podium (`utils/entradas.js`).** Works wait until they scroll into view. The first place starts in the dark and its light comes on (1100ms); the brass 1 rises, then its label. The other places arrive in order, 75ms apart, with their bars growing and their figures counting up in reserved width, so nothing shifts. Each entry plays once per visit. Nothing is hidden without IntersectionObserver or with reduced motion.

**The wall rearranges.** Filtering, sorting or paging the catalog never empties the wall: the current works dim to 40% while the answer arrives, then the ones that stay slide to their new place (680ms), the ones that go come down (200ms) and the new ones are hung behind them, 32ms apart. Skeletons are only for a wall with nothing on it. In the list view rows slide the same way and leaving rows give up their place at once. Only the latest request counts.

**A series completed.** Hanging the last missing game of a series sends a light from its nail along the rail to both ends; nails, works and tally marks answer as it passes, and the rail stays lit (2px, full brass) for good. It plays once, only when the series is completed, and waits until the series is on screen. Gradients in moving pieces use plain `rgba()` stops: `transparent` or `color-mix()` stall the first frame by about 100ms.

**Enlarging a screenshot (`VisorCapturas.vue`).** The screenshot leaves its frame and grows to fill the screen while the room goes dark (560ms, same curve as the travelling cover); its frame stays empty on the wall meanwhile. Passing from one to the next is native scrolling with snap, plus arrow keys and buttons. The corridor behind follows, so on closing the screenshot flies back to the frame of the one being viewed (440ms), and keeps tracking that frame if the page scrolls. On touch it follows the finger up or down: 110px or a flick returns it, less springs back; a double tap brings it 2.4 times closer. Always dark, in both themes.

**Opening a public gallery (`/u/:nickname`).** The name and its line rise, then the best rated work goes from 16% to full light under a soft wash, its label arrives and its stars light one by one. Each room below draws its top line in the room pigment, which cools to the plain rule, and hangs its works 75ms apart when it is reached. Once per gallery and visit: coming back from a game finds the lights on.

**Small gestures.** Going to another page brings it out of the dark in 220ms, opacity only and never on the way out, so nothing waits (`utils/cambioSala.js`; filters, tabs and travelling covers are left alone). Rare achievements, under 10% of players, catch a slanted brass reflection and their star jumps when they come into view. On the 404 page the picture lamp hesitates twice, stays lit and sways to rest.

**An empty catalog (`Content/contenido.vue`).** When a search or a filter leaves nothing, the same empty frame as the 404, smaller (150–220px), hangs beside the message, or above it on phones. The block waits 200ms for the leaving works to clear, then rises 8px and fades in (`--gd-t-capa`); 380ms in, the lamp hesitates and lights as on the 404. While results stay empty it does not replay. With reduced motion it appears at once, already lit.

**The front page moves (`Home/CuatroSalas.vue`, `utils/subrayado.js`, `styles/pared.css`).** For guests, the four rooms are four bays of wall in a row (two by two on a phone), and one work hangs in them. When the wall comes into view the work drops into Pending, and two seconds later moves to Playing by itself, once; after that the visitor moves it. Each move is a flight from bay to bay that is added to any flight still running, so changing your mind halfway never jumps. The work hangs from its nail: it lags behind as it sets off, overshoots as it stops, and the light of the new bay comes on as it lands, followed by the frame in the room's colour. The bay light is the blurred shadow of a bar above the bay, not a radial gradient, which stalled the first frame by 65ms. For players, each section waits until it is scrolled to, once per visit: a brass thread runs along its heading, works hang and rows rise. Discover changes list the way the catalog sorts: the wall dims, then what stays slides, what goes drops and what arrives hangs; only the latest tab counts. The tab underline is a single line that slides (also on the Trends index). Coming soon pages move towards the arrow pressed. Row thumbnails have square corners: clipping rounded corners while a row fades in cost an 80ms frame.

**Your gallery arrives (`User/script_perfil.js`, `style_perfil.css`).** Once per visit, never on returning from a game. The owner's name rises, then the buttons and the room index. Each room gets a brass thread along its moulding as it comes into view, its works hang one by one and its count rises to its number; the totals in the wall text count up too, the average rating does not. The empty gallery shows a dashed frame whose wall light hesitates before staying on, then a brass nail waiting for the first work. "Show all reviews" brings the extra reviews in a short queue and folding them is instant. The public gallery lights works up; the owner's gallery hangs them.

**Signing out (`components/Carga/Despedida.vue`, `store/despedida.js`, geometry shared with the loading screen in `Carga/geometria.js`).** The reverse of the loading screen: the symbol appears with the room lit and the work hung, the work rises back into the rail, the frames go dark from the far one to the near one and the brass light leaves along the rail towards the door. The session is cleared and the sign-in page mounted only when the room is dark and still (about 1.3s), because mounting it costs one long frame that would otherwise stall the frames going dark; the page is inert until then. Screen readers hear "You've signed out." The green "Goodbye" notice is gone, except under reduced motion, where signing out is instant and keeps it.

**One way of moving (`styles/card-world.css`, `utils/movimiento.js`).** The whole gallery moves with six named curves and four durations, so the same kind of act feels the same on every page. Curves: `--gd-ease` (arrives fast and settles: entrances, lights, labels), `--gd-ease-in` (speeds up as it leaves), `--gd-ease-viaje` (a work changing place: starts with weight, long brake), `--gd-ease-recorre` (a light or a stroke crossing the piece end to end), `--gd-ease-luz` (a light rising until it is on) and `--gd-ease-vaiven` (the swing of a frame just hung). Durations: `--gd-t-salida` 120ms (what closes), `--gd-t-estado` 160ms (hover, colour, press, switches), `--gd-t-menu` 180ms (menus and dropdowns opening) and `--gd-t-capa` 240ms (modals, toasts, the account panel, pieces entering or leaving a room). Animations made in JS take the same curves from `utils/movimiento.js` (WAAPI cannot read CSS variables), plus `CAJON` for the dragged panel's spring back; a test keeps both files in step and fails if a rule asks for an undefined token. A row of works being hung always uses `pared-colgar` (760ms with its swing); a single piece settling into place (a creator's portrait, the comparison pair, the puzzle answer) uses `pared-bajar` (900ms, no swing). The signature sequences keep their own timing on purpose: the theme switch, the opening, the loading screen, signing out, the account-created seal and the puzzle shake.

**Moving between views in the account panel (`User/perfil_user.vue`).** Going into Edit profile, Change password or Delete account, the new view arrives from the right (16px) and the account view leaves to the left; going back does the opposite. The old view fades in `--gd-t-salida`; the new one starts 100ms later (`--gd-t-menu` fade, `--gd-t-capa` slide with `--gd-ease`), so the two never read as a double exposure. Both share one grid cell while they swap, so the new view mounts at once and its first field takes focus without waiting for the animation; the leaving view is made `inert` and `aria-hidden` immediately. Switching back mid-way is clean. With reduced motion views swap at once.

**Copy and share buttons (`CardWorld/EtiquetaCopiado.vue`).** "Copy result" in the daily puzzle and "Share gallery" on a public gallery confirm in place. The old label lifts 4px and fades in `--gd-t-salida`; 90ms later the new label rises 4px into place (`--gd-t-estado` fade, `--gd-t-capa` slide with `--gd-ease`), and a check draws itself in front of it 150ms after the click. Both labels share one grid cell, so the button keeps its width. After two seconds the original label comes back the same way; the check erases only once it has faded. Screen readers hear the new label through a polite live region. On phones "Share gallery" opens the system share sheet instead. With reduced motion the label swaps at once.

**Dragging the account panel closed (`utils/arrastreCierre.js`).** With a finger, the account settings panel follows a sideways drag 1:1 and its backdrop lightens with it. On release it closes when it has travelled more than a third of its width or the finger was still moving fast; a finger that stopped before lifting carries no speed, so it springs back (380ms, `cubic-bezier(0.32, 0.72, 0, 1)`). Dragging inwards gives at most 14px of resistance. Touching it while it springs back picks it up where it is. Vertical drags stay native scroll (`touch-action: pan-y`), and neither the panel nor its backdrop scroll the page behind. Mouse and keyboard are unchanged.

**Language (`src/i18n/`, `components/Idioma/SelectorIdioma.vue`).** The interface speaks English and Spanish (Spain, informal "tú", «» quotes, a space before %). The first visit follows the browser; a choice is kept on this device (`localStorage` `gr-idioma`) and beats the browser. `cambiarIdioma` sets `<html lang>`, re-titles the tab and fires the window event `gr-idioma`. Texts live in one file per area (`i18n/textos/<area>.js`, `{ en, es }`); a test fails if the two languages differ in keys or placeholders, or if a text is empty. Plurals are `{ one, other }` objects resolved with `Intl.PluralRules`; numbers and dates go through `numero` and `fecha`, so Spanish reads "12.345 juegos" and "22 dic 2026". Short RAWG labels (genres, ESRB ratings, requirement labels, credit roles) go through `datoRawg(type, value)`, which returns the original when there is no entry; RAWG descriptions and reviews stay in the language they were written in. The legal pages keep both versions inside the same component, one `<article>` per language, so their styles and table of contents still apply. Where the selector sits: a round "EN"/"ES" button next to the theme switch in the header on desktop and, for guests, on phones too; signed in at 760px and below it moves into the account menu as the name of the other language; and the account settings panel has a "Language" group with two segmented options. Changing language deciphers the open view (`i18n/transicion.js`): Vue repaints in the new language first, then, before the browser paints, every text that changed on screen is written back frame by frame. The old text turns into hieroglyphs from left to right (190ms), the glyphs keep changing every 75ms and take the shape of the new words at 250ms, and the new text appears from left to right over up to 380ms; the start sweeps from the top of the screen to the bottom over 220ms, so the whole change takes about one second. Off-screen text keeps the old wording for 1.4s and deciphers if it scrolls into view during that time; after that it switches at once. Other routes simply open in the new language. Elements that only exist in one language (the legal articles) start from the text that sat in the same place. The last frame is always Vue's text, and a node Vue changes mid-way is released. The glyphs are 28 original signs inspired by Egyptian hieroglyphs (eye, ankh, water, reed, sun…), drawn by `frontend/scripts/glifos.mjs` into a 3 KB WOFF at U+E000–U+E01B (`assets/fonts/glifos.woff`, inlined in the CSS). `styles/glifos.css` adds that font to the Gloock and Hanken Grotesk families for that range only, with the advance width of an average letter so lines barely reflow. With reduced motion the text changes at once.

**Switching galleries (`styles/tema.css`, `base/ondaTema.js`, `cambiarTema` in `base/script_app.js`).** Changing theme is turning the gallery lights on or off, and each direction has its own gesture, both starting at the switch (the button in the header, or its icon in the account menu). Both open with a 460ms wind-up, then run as a View Transition.

- **Night to day, an impact (1150ms).** Two thin brass rings close on the switch, which glows, shrinks and trembles. Then it kicks back and the day bursts out as a circle with a 140px feathered edge and a brass rim, fast at first and braking. A shock wave right behind the light pushes text, frames and images up to 24px outward and lets them settle.
- **Day to night, a black hole (1350ms).** The switch falls into a black horizon with a spinning disc of trapped light. Only the light falls in: the day drains towards the switch as a closing circle, faster and faster, shedding spiral wisps of cream and brass, while the content of the page stays where it is. What the light leaves behind gives up to 18px towards it and settles. The hole swallows the last light, snaps shut with one faint ring, and the switch pops back.

The page is bent by an SVG displacement filter whose map follows the edge of the light, only in Chromium; it is dropped mid-way if frames run slow. Other browsers keep everything else. Per-element color transitions are suspended during the switch, so the new theme arrives settled. A View Transition paints the old page as a still image, so a playing video would freeze until the light reached it. Blocks marked `data-tema-vivo` (the Home projection room, and each frame in the game page corridor) are therefore captured on their own while a video in them is playing and on screen; the projection room always is, because its pieces move separately with the scroll. They switch theme at once, keep playing live and are bent by their own copy of the filter; the header and anything floating fixed (`data-tema-fijo`) are captured separately too, so they stay put above the page. The page can be scrolled during the switch: the old room is captured whole, in blocks of up to a screen and a half, including what is off screen, so whatever the scroll uncovers is still in the old theme until the light leaves it. Each block follows its live element, and pieces that move on their own (`data-tema-foto`: the pinned stage, the corridor and its frames) are always their own block; `data-tema-ancla` marks the piece whose motion and scale stand for the stage. The light stays centred on the switch. When the videos in the corridor are paused, the light passes over them like the rest of the page. The sun and moon icons hand over with a 90° turn. Without View Transitions (and `view-transition-class`), or with reduced motion, the switch is instant.

## Brand Mark

**"Pasillo con raíl" (corridor with rail).** The room seen from its entrance: three frames receding toward a vanishing point under the rail the works hang from. Only the first frame holds a work, filled in brass; the rail is a thin wedge that ends in a point, so the gallery reads as continuing. The wordmark is "Game Rank" in Gloock 400, converted to paths.

- **Colour:** two-tone by default (structure in ink, work in brass), with night and day versions. One-ink black, reversed white and brass versions exist for when colour is unavailable; the reversed version is never the day file on a dark ground.
- **Files:** `frontend/src/assets/brand/` holds the symbol (day, night, black, white, brass), the small cut, horizontal and stacked lockups (day, night) and the app icon. The shell uses `components/Brand/BrandMark.vue` (inline SVG, frames in `currentColor`, work in `--gd-brass`); the header hides the wordmark text at 520px and below, and at 920px and below when signed in (the nav needs the room).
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
