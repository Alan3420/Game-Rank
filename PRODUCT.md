# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Academic project. Two audiences:

- **Players** (primary end user): people who play video games and use Game Rank with equal weight for three jobs: organizing their personal collection (backlog by status), deciding what to play next (catalog, filters, trends, community reviews), and publishing their own ratings and reviews.
- **Evaluators**: the academic reviewers who judge the project. They assess completeness, coherence between documentation and implementation, accessibility, and technical quality.
- **Admins**: moderators who manage user accounts and moderate comments.

## Product Purpose

A web platform to discover, rate and organize video games. Game data comes entirely from the RAWG API; Game Rank adds the personal and community layer on top: favorites, per-game play status, ratings and comments, plus admin moderation. Success means a player can find a game, decide whether it is worth playing, track it through their collection, and share an opinion, all within one consistent product.

## Positioning

Not confirmed. The product combines catalog discovery, personal backlog tracking and community reviews in one place; no claim of a unique mechanism over neighboring products (RAWG, Backloggd, similar trackers) has been made. Do not invent one.

## Operating Context

- Public routes: Home (`/`), Login, Register, Terms (`/terminos`), game detail (`/game/:id`, where saving, rating and reviewing ask to sign in) and player galleries (`/u/:nickname`). Everything else requires a session; unauthenticated visitors are redirected to `/login`.
- Authenticated routes: catalog with filters (`/content/overview`), profile with collection (`/profile`, `/user/profile`), trends (`/tendencias`).
- Admin routes: user management (`/admin/users`), comment moderation (`/admin/comments`). Non-admins receive a 404 instead of a 403 to hide their existence.
- Deployed at https://game-rank-2h1.pages.dev/ (frontend, Cloudflare Pages); backend FastAPI (uvicorn) on Google Cloud Run (europe-west4) with TiDB Cloud (MySQL-compatible); also packaged with Docker Compose for local use.

## Capabilities and Constraints

- **Stack:** Vue 3 + Vite + Vue Router + PrimeVue/PrimeIcons + Axios + DOMPurify + GSAP/ScrollTrigger (frontend); FastAPI + Pydantic + SQLAlchemy + Alembic + JWT (PyJWT) + MySQL (backend), interactive API docs at `/docs`.
- **Game data is external.** There is no video game entity or table. Owned tables (`favorites`, `comments`) store only `id_game_api` as a reference attribute to RAWG. All titles, covers, genres, platforms, dates and Metacritic scores come from RAWG at request time.
- **RAWG limits:** pagination is capped at 500 pages regardless of the reported count; images may be missing or invalid (a placeholder exists).
- **Collection statuses:** `pendiente`, `jugando`, `pausado`, `completado` (stored in Spanish), shown as Pending, Playing, Paused, Completed.
- **Comments:** text description (max 255 chars) plus an integer rating; editable (tracks update date); moderated by admins.
- **Roles:** `user` and `admin`. The seed data has no admin account.
- **Public galleries:** every account has a page at `/u/<nickname>` with its games by status and its reviews; never the real name or email. Public by default, hidden with the "Public gallery" switch in account settings. A hidden gallery and a nickname that does not exist look the same to visitors. Hiding it does not remove the reviews from game pages, where they stay signed with the nickname.
- **Recommendations:** `GET /content/para-ti` builds a taste profile from the player's gallery (RAWG genres and tags, weighted by status; reviews of 4-5 add, 1-2 subtract) and returns up to 12 games not in the gallery, each with the gallery game it most resembles. `GET /content/overview/{id}/parecidos` returns up to 8 games sharing tags with a game, excluding its series and the player's gallery. Shown as the "For you" tab of Discover on Home (only when there are results) and as "More like this" on game detail.
- **Community trends:** four rankings of up to 8 games (most collected, top rated, most reviewed, most favorited). Top rated requires at least 3 reviews (`MIN_RESENAS_VALORADOS`); ties share a place and are ordered deterministically.

## Brand Commitments

- **Name:** Game Rank. Logo "Pasillo con raíl" (corridor with rail): three frames receding under a gallery rail, the first frame's work in brass, with a Gloock wordmark outlined to paths. Two-tone by default (ink structure, brass work), plus one-ink, reversed, brass, small cut, horizontal and stacked lockups and app icon in `frontend/src/assets/brand/`; inline in the shell via `components/Brand/BrandMark.vue`; favicon, web icons and `og-image.png` in `frontend/public/`.
- **Design system:** the visual identity is "The Collector's Gallery" (night gallery by default, day gallery as the light theme; Gloock and Hanken Grotesk; brass as the only accent; thin floating frames), documented in `DESIGN.md` (tokens in `frontend/src/styles/card-world.css`). `DESIGN.md` and the code are the source of truth; `Game-Rank-Guia-Estilos.pdf` is regenerated from `.impeccable/guide/guia-estilos.html` and must not diverge. Earlier identities (the "collectible card" world with Barlow and the "Card G" logo; indigo, Sora and the neumorphic shell before it) are retired.
- **UI language:** English only, across every view, label, message and ARIA string, even though documentation, code comments and stored values are in Spanish.
- **RAWG attribution is mandatory** wherever RAWG data is presented as a product surface; it currently lives in the footer (`App.vue`) and in Terms section 06.

## Evidence on Hand

- Real game data via RAWG (covers, Metacritic scores, release dates, trailer wall on Home).
- Seed data for local testing (`python -m app.cli seed`).
- 101 backend unit tests covering comments, favorites, users, recommendations, the game label, the series order, author retrospectives, On this day and the daily puzzle, plus 33 API contract tests over the 41 routes and 18 end-to-end Playwright tests (desktop and mobile) with a mocked API.
- Terms and Conditions page with content attribution.
- No testimonials, user counts, press, or usage metrics exist. Do not fabricate them.

## Product Principles

1. **RAWG supplies the facts, Game Rank supplies the player.** Never present external game data as owned; the value added is personal status, ratings and community voice.
2. **Discovery, tracking and opinion are equal citizens.** No surface should bury one job to promote another.
3. **Documentation and implementation must agree.** The style guide, README and code describe the same product; divergences are defects, since evaluators judge the coherence.
4. **Accessible by requirement, not by afterthought.** Every new or changed surface ships meeting the accessibility standard below.

## Accessibility & Inclusion

WCAG 2.1 AA is a required standard for all surfaces, in both light and dark themes.
