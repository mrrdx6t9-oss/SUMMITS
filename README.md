# SUMMITS

An interactive mountain atlas by Ritam Bag. The four chapters connect mountain heights, plate movement, alpine habitats and a descent into limestone caves.

[Desktop and mobile designs in Figma](https://www.figma.com/design/DUmy3qdYiqUBu6nmgHGi8R)

## Run locally

Use Node.js 22.12+ or 24 and npm. From the project root run

```sh
npm ci
npm test
npm run dev
```

Open the local URL printed by Vite. For a production check, run `npm run build` and then `npm run preview`. The static output is in `dist`. The original four atlas chapters are static. This Pebble feature branch needs secure API and session storage configuration; see the Pebble setup below. For test-only local interaction use the fixture server after building.

## Deploy with Vercel

1. Open [New Project](https://vercel.com/new) and choose your personal Hobby team.
2. Import [mrrdx6t9-oss/SUMMITS](https://github.com/mrrdx6t9-oss/SUMMITS). If it is missing from the list, grant Vercel access to this repository in the GitHub integration.
3. Keep the root at the repository root, select **Vite**, and use **npm run build** with output **dist**. Leave environment variables empty.
4. Click **Deploy**. Open the generated URL on desktop and mobile. Check the sound button and all four chapters. Future pushes to the production branch trigger builds when Git integration is enabled.

[Vercel’s Vite documentation](https://vercel.com/docs/frameworks/frontend/vite) · [Git deployments](https://vercel.com/docs/deployments/git)

## Explore

- **#home** — Tap any summit marker, click a visible slope or use the sortable peak index. Press Escape to dismiss a profile. Click the Everest text to trigger the wind and snowstorm.
- **#formation** — Scroll through the rising cross section, select any of four geological mechanisms, then follow the India–Eurasia timeline.
- **#biodiversity** — Cross four altitude zones. Continue with the mouse wheel, touch or keyboard through the four cave stages.
- **#about** — Creator profile, GitHub link and a Sikkim landscape gallery.

The hash routes also work on static hosting under a subdirectory. The audio switch starts off. Wind is synthesised in the browser. The Everest sound is a separate one-shot effect. Reduced motion removes smooth scrolling, particle animation, the loading counter, parallax and the pinned cave sequence. The same cave notes remain in reading order.

## Sources and artwork

Each chapter ends with numbered references from `src/data.js`. Heights are rounded to whole metres. The Mont Blanc figure uses the 2023 snow surface measurement. This is an illustrated panorama, not a surveying tool. The terrain profiles and cave path combine different locations. Particle glows are artistic effects.

Original terrain is generated offline with `tools/terrain.cpp`. The corresponding ridge profiles in `src/ridges.json` drive hit testing. All WebPs are committed. Only to regenerate them, run `sh tools/render.sh` on Linux with g++, OpenMP, libwebp.so.7 and ImageMagick 6.

Photographs are locally served WebP renditions from the [Unsplash license](https://unsplash.com/license) collection.

- [Volcanic eruption](https://unsplash.com/photos/a-volcano-erupts-lava-as-the-sun-sets-YAZu3byNhlY)
- [Misty pine forest](https://unsplash.com/photos/dark-misty-mountains-covered-in-pine-trees-Z5ygexMxBzw)
- [Limestone cavern](https://unsplash.com/photos/limestone-rock-formations-in-cave-nClxKzCIGIs)
- [Milky Way over mountains](https://unsplash.com/photos/the-milky-way-galaxy-above-a-dark-mountain-landscape-KRW6npVtr2s)

Vite bundles React, GSAP ScrollTrigger, Lenis, Three.js and the three typefaces via Fontsource. The WebGL particle renderer and scroll effects load separately. To reproduce the performance check, serve the built files with HTTP compression, then run Chrome DevTools Lighthouse in mobile mode. Device, network and GPU affect the result.

## Seasonal edition

The sun and moon button remembers the display mode. Each season runs for 30 seconds. Use the season dial to advance or pause. Reduced motion starts paused. Portrait supplied by Ritam Bag.

Additional photography under the [Unsplash License](https://unsplash.com/license)

- [Autumn](https://unsplash.com/photos/autumn-forest-with-a-mountain-in-the-background-uQr4UIYM07Q)
- [Leopard](https://unsplash.com/photos/snow-leopard-walking-on-snowy-ground-RmBzZVlLK7E)
- [Winter](https://unsplash.com/photos/snowy-mountain-peak-under-a-clear-blue-sky-l6x954tJsaA)
- [Goose](https://unsplash.com/photos/a-flock-of-bar-headed-geese-standing-in-a-grassy-field-ftw_ZgE-3_I)
- [Tahr](https://unsplash.com/photos/white-and-grey-goats-on-rock-_8QsyQkUACE)
- [Summer](https://unsplash.com/photos/mountain-lake-surrounded-by-rocky-terrain-V43Mnktn09U)
- [Glacier](https://unsplash.com/photos/glacier-with-deep-blue-crevasses-JmkwFahBIMQ)
- [Spring](https://unsplash.com/photos/mountain-stream-in-green-valley-Mz9s6421Lb8)
- [Trees](https://unsplash.com/photos/sunlight-filtering-through-a-dense-pine-forest-canopy-o36Q51fY8HM)
- [Everest](https://unsplash.com/photos/mt-everest-izOae89oonk)
- [Bat](https://unsplash.com/photos/a-bat-hangs-from-a-rock-wall-in-darkness-28gIbWVnNSw)

## Peak photographs

Each card loads a scaled WebP copy from Wikimedia Commons. The display crops to fit the card. Each photograph retains its listed license.

- [Everest](https://commons.wikimedia.org/wiki/File:Mt._Everest_from_Gokyo_Ri_November_5%2C_2012.jpg) by Rdevany / Wikimedia Commons / [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- [Kangchenjunga](https://commons.wikimedia.org/wiki/File:Kangchenjunga_PangPema.JPG) by Tomabarker / Wikimedia Commons / [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- [Fuji](https://commons.wikimedia.org/wiki/File:View_of_Mount_Fuji_from_%C5%8Cwakudani_20211202.jpg) by Suicasmo / Wikimedia Commons / [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- [Denali](https://commons.wikimedia.org/wiki/File:Wonder_Lake_and_Denali.jpg) by Denali National Park and Preserve / Wikimedia Commons / [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)
- [Kilimanjaro](https://commons.wikimedia.org/wiki/File:Kilimanjaro_from_Amboseli.jpg) by © Sergey Pesterev / Wikimedia Commons / [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- [K2](https://commons.wikimedia.org/wiki/File:Chogori.jpg) by Zacharie Grossen / Wikimedia Commons / [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- [Mont Blanc](https://commons.wikimedia.org/wiki/File:Mont_Blanc_Aiguille.jpg) by Hseugut / Wikimedia Commons / [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- [Aconcagua](https://commons.wikimedia.org/wiki/File:Aconcagua2016.jpg) by Bjørn Christian Tørrissen / Wikimedia Commons / [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- [Ben Nevis](https://commons.wikimedia.org/wiki/File:BenNevis2005.jpg) by Thincat / Wikimedia Commons / Public domain
- [Kosciuszko](https://commons.wikimedia.org/wiki/File:Mount_Kosciuszko_with_snow.jpg) by Martinjohnbudden / Wikimedia Commons / [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)


## Sikkim field photography

The About chapter contains two local Sikkim landscape photographs; the original three Sikkim biodiversity photos remain archived with their credits. The Biodiversity chapter now presents six representative global montane regions instead. Every card links its creator, source and license; originals were resized and converted to WebP, and the layout crops them for display. The copies retain the source license.

- [Red panda resting in a Sikkim forest](https://commons.wikimedia.org/wiki/File:A_Red_Panda.jpg) — Tej Patel / [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0)
- [Gurudongmar Lake, North Sikkim](https://commons.wikimedia.org/wiki/File:Gurudongmar.Lake.jpg) — StoriesofKabeera / [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0)
- [Himalayan monal in flight, Pangolakha Wildlife Sanctuary](https://commons.wikimedia.org/wiki/File:HIMALAYAN_MONAL.jpg) — ARIJITSEN / [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0)
- [Rhododendrons in Yumthang Valley, North Sikkim](https://commons.wikimedia.org/wiki/File:Rhododendron_Sikkim.jpg) — Schwiki / [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0)
- [Misty morning in Yumthang Valley, Sikkim](https://commons.wikimedia.org/wiki/File:Yumthung_valley%2C_Sikkim.jpg) — Ujwala Bhat / [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0)


## Global mountain edition

Formation has three illustrated scrolling case studies: Everest (fold/thrust), Margherita Peak on Mount Stanley (fault-block range), and Ojos del Salado (volcanic). The fault-block example is the Rwenzori's highest summit, not an asserted worldwide record. Ojos del Salado uses the Smithsonian Global Volcanism Program's current 6,879 m figure; other surveys differ. The dome diagram remains an additional mechanism, outside the three broad types.

The Biodiversity chapter compares mountain habitats across six continents, retaining the altitude-zone and cave experiences. Educational references are in `src/worldData.js` and the formation bibliography in `src/data.js`.

Nine new source photographs have 3840-pixel-wide WebP masters and 640/1440-pixel responsive variants. The source aspect ratios are retained except the cropped Ojos panorama, flagged in the credit. The existing Sikkim landscapes have 3840-pixel versions. Formation, cave and About covers use 3840-wide versions of the same originals; the existing portrait-oriented biodiversity cover has a 3072-wide crop because its original width is only 3072 pixels. No original is enlarged to simulate 4K. Larger versions are loaded only when screen density warrants them, or when the user opens a full-photo link.

### Global photography

All resized versions retain their source licenses, and each photo has its attribution and license in the interface. See `src/worldPhotos.json` for full metadata.

- [everest](https://commons.wikimedia.org/wiki/File:Mount_Everest%2C_Himalayas.jpg) — Vyacheslav Argenberg / [CC BY 4.0](https://creativecommons.org/licenses/by/4.0)
- [ojos](https://commons.wikimedia.org/wiki/File:Ojos_del_Salado_02-2020.jpg) — Calvmoes / [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) (cropped panorama)
- [stanley](https://commons.wikimedia.org/wiki/File:Mount_Stanley_Glacier.jpg) — Byekwaso Blasio / [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0)
- [andes](https://commons.wikimedia.org/wiki/File:Andean_cloudforest_-_Mindo.jpg) — nearsjasmine / [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0)
- [himalaya](https://commons.wikimedia.org/wiki/File:%28A%29_Valley_of_flowers%2C_Garhwal_Uttarakhand_India.jpg) — Alosh Bennett / [CC BY 2.0](https://creativecommons.org/licenses/by/2.0)
- [afromontane](https://commons.wikimedia.org/wiki/File:Bog_in_Mulyambuli_valley_Rwenzori.jpg) — Rafał Kozubek / [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0)
- [alps](https://commons.wikimedia.org/wiki/File:Alpine_meadows.jpg) — Peter Sabol / [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0)
- [rockies](https://commons.wikimedia.org/wiki/File:Tundra_in_Rocky_Mountain_National_Park.jpg) — atbaker / [CC BY 2.0](https://creativecommons.org/licenses/by/2.0)
- [southern-alps](https://commons.wikimedia.org/wiki/File:Hooker_Valley_Track%2C_Mount_Cook%2C_New_Zealand.jpg) — Bonito Coquito / [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0)

Cover credits: Izabela Kraus (eruption), Laura Chouette (forest), Tim Raderschad (cave), Sreehari Devadas (night sky), all on Unsplash under its free photo license; original links above. XL covers retain the original site crop.

## Pebble companion (feature branch)

Pebble is an original single-colour 2D animated companion. Seasonal gradients, cursor-following eyes, expressions and chapter-specific idle, jumping, walking and floating animations use CSS/SVG, including reduced-motion support.

Learning and Tour have gold crown marks in the navigation. Learning includes curated practice, Gemini-generated multiple-choice quizzes, browser-local progress and preference storage, and suggested chapters. Premium Tour delivery, purchases, accounts and token balances are deliberately deferred. Pebble's voice option uses the browser's speech recognition and synthesis; support and microphone permissions vary. Chat transcripts stay in memory during the active visit, not browser storage. Text questions and recent context are sent to Gemini, with interaction storage disabled in the request; provider data handling still applies. Visitors should not submit sensitive information. Optional web research sends only the current question to Firecrawl and supplies search-result excerpts to Gemini; linked sources are resolved server-side from provider results. No Google Search grounding request is made.

### Configure a preview before production

Create and connect a durable Upstash Redis database in Vercel. In the project's **Preview** environment variables, set:

| Name | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Google AI Studio API key; server only |
| `PEBBLE_UNLOCK_CODE` | Five-minute extension code supplied privately by the project owner |
| `PEBBLE_ACCESS_CODES` | Optional server-only JSON object with keys `10`, `20`, `30`, and `forever` and private string code values |
| `UPSTASH_REDIS_REST_URL` | Upstash HTTPS REST endpoint |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash write-capable REST token |

The integration also accepts Vercel Marketplace's `KV_REST_API_URL` and `KV_REST_API_TOKEN` aliases. Optional `PEBBLE_MODEL` defaults to `gemini-helium`. `FIRECRAWL_API_KEY` is a server-only optional key for authenticated search; without one the documented limited keyless API is used. Research uses one Instant search (up to five trusted-domain results, no scraping) per request. `PEBBLE_RESEARCH_DAILY_LIMIT` defaults to 10 and is capped at 10 per UTC day, in addition to the existing 60 daily AI requests and 12 per trial. At the documented 2 credits per 10 results, this limits search to 20 credits/day. Provider limits and billing still apply; keep free quota and do not enable paid fallback. No automatic paid model fallback is used. The UI indicates research only when a citation matches the returned source list. Never use the Vite public environment variable prefix for secrets. Never commit or share API keys, the production unlock code or Redis tokens.

The server sets a random, persistent, HTTP-only session cookie, creates one 180-second trial, and accepts each distinct configured tier (5, 10, 20, 30 minutes, or unlimited) once per browser session after expiry. Redis owns the deadline, redeemed tiers, code attempt limits and AI quotas. Unlimited access has no time expiry; the 12-request guest AI allowance renews each UTC day for unlimited sessions, while existing shared daily caps remain in force. The session requires its browser cookie (renewed upon access). Closing/reopening, reloading and ordinary server restarts do not reset time. The UI fails closed if access cannot be verified; it unmounts all chapters after expiry, and the server rejects expired AI requests. Guest identity is browser-specific: clearing cookies, different devices or private browsing can create a new guest session, subject to rate limits. Static assets and this public source repository are not DRM-protected. Strong cross-device premium access requires authenticated accounts and server-side entitlement enforcement in a later release.

No new payment integration is included. Do not merge until the preview has been configured, verified with a real Gemini request (including grounded sources), and tested against the real Redis service. Configure Production separately only after approval. Existing production stays on the prior commit.

### Tests

`npm test` verifies existing photos and chapters plus API contract, trial state, expiry, invalid code, all access tiers, repeat redemption rejection, cross-origin rejection, Gemini response parsing and quiz validation. Pebble test doubles are isolated in `tools/pebble-test-support.mjs`; there is no production mock mode. For local UI testing, build and run `node tools/pebble-browser-fixture.mjs` from the repository root. It binds a separate localhost-only server and supplies test-only session and AI fixtures. For automated browser coverage, install Playwright separately and run `node tools/test-pebble-browser.mjs` after the build (optional `PLAYWRIGHT_MODULE`, `CHROMIUM_BIN` and `AXE_MODULE` environment overrides). Live provider, storage, actual voice-device and paid access testing remain separate.

[Gemini Interactions API](https://ai.google.dev/gemini-api/docs/interactions) · [Firecrawl Search API](https://docs.firecrawl.dev/api-reference/endpoint/search) · [Upstash REST API](https://upstash.com/docs/redis/features/restapi)

## Premium gateway (staged)

Learning and Tour open the shared six-plan gateway. The existing guest timer remains server-owned and continues while the gateway is open. Free Learning remains available while guest access is active. Expired visitors can reopen the gateway without restarting the trial.

The catalog is owned by `/api/premium`, implemented by `server/premium-catalog.js`. USD prices are display amounts; checkout uses the approved fixed INR prices in paise. `PREMIUM_PLAN_OVERRIDES` (optional JSON object, keyed by paid plan ID) accepts `priceCents`, `pricePaise`, `durationUnit`, `durationCount`, `devices`, and `profiles`. Do not rewrite previous entitlement snapshots when implementing purchase fulfillment.

Configure `PREMIUM_DISCOUNT_CODES` as a server-only JSON mapping of uppercase codes to integer discounts between 1 and 100. Never commit actual code values. A 100% code selects Permanent only; a valid quote is not an entitlement. Codes are checked server-side, rate-limited via the existing Redis connection, and never returned in API responses. Renew the master code before public release and restrict its redemption in the eventual account flow.

Real checkout is disabled until a merchant adapter and verified payment claim are implemented. Google authentication, account/profile management and server-side membership checks are implemented below but require OAuth credentials. Payment return parameters and UI quotes must never grant premium access. Test mode is required before setting up live payments. No live payment is performed by this stage.


### Test QR checkout

The paid plan checkout generates a unique, non-payable test QR. `POST /api/premium` with action `test-qr` accepts only the plan ID and optional discount code; the server calculates the amount in INR paise, revalidates the code, and rate-limits generation. The client never supplies a payable amount. Every QR contains only a plainly marked test reference, plan, amount and five-minute display expiry. It is not a UPI URI or a merchant payment order. Scanning it cannot collect money or create an entitlement. No merchant credentials are required. The default QR uses the same dark background and seasonal module colours as the About portrait QR. Standard QR switches to dark modules on white without changing the payload; some readers do not support inverted QR colours. A normal QR reader can inspect the test text, but payment apps reject it because it is not a UPI payment URI.

When connecting a merchant account, replace the test artifact with a provider-created fixed-amount single-use merchant QR, store the authoritative order and plan snapshot, and verify the unique payment server-side (including amount, currency, status, and reconciliation) before issuing a one-time Google account claim. Never treat a scan, a user-supplied receipt, or the test reference as proof of payment. Keep test and live merchant configurations separate.


### Google sign-in and membership (preview)

Create a Google OAuth **Web application** with the stable preview origin and the exact callback below. Set its consent screen to testing and authorize intended test users before sign-in.

- Authorized JavaScript origin: `https://summits-git-feat-premium-gateway-mrrdx6t9-7877.vercel.app`
- Authorized redirect URI: `https://summits-git-feat-premium-gateway-mrrdx6t9-7877.vercel.app/api/member?oauth=callback`
- Preview-only server variables: `SUMMITS_AUTH_ORIGIN` (origin above, no trailing slash), `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`.
- Never commit the client secret. Configure Production separately after review.

Google authorization uses PKCE, a single-use Redis state bound to an HttpOnly cookie, and signed Google ID token verification (issuer, audience, expiration, nonce, verified email). The stable Google subject, not an editable email, identifies returning accounts. Invitations bind a Gmail or Google Workspace address to its verified Google subject on first sign-in. The owner can add or remove authorized accounts, and each account has one active session (not hardware fingerprinting). Removing an account or signing in again invalidates its previous session. Sessions expire after 30 days; lifetime memberships do not expire. Learning profiles have separately stored chapter and quiz progress, and the owner can create/rename up to the plan limit. Owners and authorized accounts can select shared profiles. Existing guest trial and AI limits remain separate; Premium uses the existing shared daily AI quota per membership.

A valid master code can grant a Permanent membership only after Google verification. Paid plan memberships remain unavailable until verified merchant order fulfillment is integrated: test QR creation/scanning cannot produce a payment claim. Rotate the master code before production. Membership records for Preview and Production use separate Redis namespaces. Existing trial state is unchanged. Test-mode master claims must not be treated as paid orders. Guided Tour is now available as an interactive preview for active members. Public assets/source are not DRM protected.

`node tools/test-members.mjs` tests the OAuth and API boundary with isolated test doubles and locally signed test tokens. Optional `python tools/test-members-lua.py` exercises the actual membership Lua transitions against an isolated in-memory Redis double (Linux liblua5.4). Real Google sign-in and end-to-end browser integration need credentials and a browser verification pass.


### Premium learning experience and invitations

Active members see Learning and Tour directly, without purchase plan cards or navigation crown marks. The Pebble timer displays infinity while membership access is active; the server still enforces the exact expiry date and AI quota. Learning includes a seasonal dashboard, synchronized profile progress, quiz accuracy, chapter trail and next chapter, and membership controls. Tour has an interactive atlas, ten guided photo expeditions, and real elevation meshes for free exploration.

Owners may authorize multiple Google email addresses in one atomic invitation batch, within the plan's account limit. Each invited account must sign in with its authorized Google identity. Per-membership and shared daily invitation limits prevent repeated removal/re-invitation abuse. Transactional invitations use the Gmail API with a dedicated sender account and send-only OAuth permission. They are individually addressed, not CC'd. To activate sending, configure the Gmail API in a separate Google OAuth client and authorize the dedicated mailbox for `https://www.googleapis.com/auth/gmail.send` only. Set the server-only `SUMMITS_GMAIL_SENDER`, `SUMMITS_GMAIL_CLIENT_ID`, `SUMMITS_GMAIL_CLIENT_SECRET`, and `SUMMITS_GMAIL_REFRESH_TOKEN` in the intended Vercel environment. Never use the membership login client for sender authorization, commit credentials, or request mailbox read access. Use the existing `SUMMITS_AUTH_ORIGIN` for the sign-in link. Email submits only after Redis accepts the invitation. Provider acceptance is not a delivery guarantee; failures do not revoke the authorized account. Owners can copy the sign-in link when email is unavailable. Test/master-code invitations say the owner invited the recipient rather than falsely stating a purchase occurred.


### Tour expedition atlas (preview)

Active Premium members can open the full-screen Tour from navigation. The WebGL globe uses public-domain [Natural Earth 1:110m land polygons](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/) with Canvas fallback and continent filters. Ten peaks have guided photo journeys and one 20 × 20 km elevation mesh each. Real DEM samples are downloaded on demand from the same deployment (about 135 KB per peak) and transferred to the sandboxed iframe only for allowlisted peak requests. The source grid is 225 × 225 (89.3 m spacing), reduced to 113 × 113 on small screens; original DEM source resolution varies. The visual heightfield, snow and lighting are illustrative; it is not satellite imagery, a trail map, or safe for real navigation. Orbit, flight and near-surface exploration have keyboard and touch controls. Guided progress remains browser-local, scoped to membership and learning profile. Test with `node tools/test-tour.mjs && node tools/test-terrain.mjs`. Public elevation assets are not DRM protected.

**Terrain provenance:** [Mapzen / Tilezen elevation tiles](https://registry.opendata.aws/terrain-tiles/) (Terrarium encoding), with 124 source tiles sampled, rounded to metres, and packaged as signed 16-bit elevation arrays. Source tile coordinates, bounds, elevation range and grid parameters are recorded inside each JSON file. [Terrain provider attribution and license details](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). Elevation includes USGS 3DEP, GMTED2010 and SRTM; NOAA ETOPO1; EU-funded Copernicus EU-DEM; © Environment Agency 2015 UK data (all rights reserved); © Commonwealth of Australia (Geoscience Australia) 2017; and ArcticDEM derived from DigitalGlobe imagery, NSF awards 1043681, 1559691 and 1542736. Other source providers and terms are listed in the linked source attribution.

### Expedition field challenges

Each of the ten destinations includes an original Canvas 2D game, playable from its atlas card, guided expedition, or 3D terrain view: Everest Icefall Leap (runner), Kangchenjunga Five Treasures (collect/photograph), Mont Blanc Glacier Slalom (gates), Kilimanjaro Safari Lens (wildlife identification), Denali Arctic Supply Drop (catch/avoid), Fuji Crater Echoes (sequence recall), Aconcagua Windwalker (balance), K2 Karakoram Ascent (dodge), Ben Nevis Highland Trail (maze), and Kosciuszko Snowy Mountain Pairs (memory). Pebble uses regional non-ceremonial expedition gear in the atlas, terrain, guided expedition and game art. A pause/restart/return flow, desktop shortcuts and touch controls are included. Minigame scores remain session-only; first victories are now recorded as cosmetic rewards and do not grant membership or change expedition completion. Safari identification is illustrative; minigames are not real-world climbing instructions. Test `node tools/test-games.mjs`.

### Expedition progression and base camp

The passport awards one dated stamp per first guided completion and 100 XP; the arcade awards one named treasure and 50 XP per first victory. XP is derived from allowlisted unique mountain records (maximum 1500); previous journal completions migrate without invented dates. Ranks at 0/150/400/750/1200 XP are Wanderer, Trekker, Mountaineer, Alpinist and Summit Legend. Regional outfits remain automatic by default; an earned outfit can be worn anywhere after completing its journey or winning its challenge. Rank milestones unlock a pin, backpack and lantern. Base camp scenery themes unlock at 0/300/750 XP and display earned field treasures and existing credited photo postcards. The iframe communicates only validated cosmetic actions; its parent stores the versioned record under the existing membership/profile-scoped browser-local journal key plus `:rewards`. It does not use Redis, cloud save, payments or membership entitlements. Progress is client-editable and must not be treated as evidence of identity, payment or achievement for external rewards. Original game scores are not persisted. Concurrent tabs may have stale visible state until reopened.

Weather is simulated (not forecast data): automatic regional scene sequence or selectable clear/cloud/snow/storm/aurora, optional rotating dawn/day/dusk/night lighting, and opt-in synthesized wind with weather-specific filtering. Reduced-motion disables weather animations. Aurora is artistic, not a prediction of local visibility; terrain/photo weather is an overlay, not a physical simulation. Postcards use existing licensed photographs rather than player screenshots. Run `node tools/test-rewards.mjs`, `node tools/test-tour.mjs`, `node tools/test-terrain.mjs`, and `node tools/test-games.mjs`.

### About — premium questions and public feedback

About has separate contact forms. Active Google-verified Premium members may submit questions; the server independently checks the membership cookie, session and active flag. The recipient defaults to the configured `SUMMITS_GMAIL_SENDER` (optional server-only `SUMMITS_CONTACT_RECIPIENT` override). Replies use only the verified member email, not a visitor-provided address. Public feedback is anonymous and contains a category, optional 1–5 rating and message; it also remains available after trial expiry. Both use `POST /api/contact` with bounded same-origin JSON validation. Questions use the fixed Gmail destination; feedback goes through a server-only Google Apps Script Web App to the owner's private Google Sheet. Configure `SUMMITS_FEEDBACK_URL` (the deployed HTTPS /exec endpoint) and `SUMMITS_FEEDBACK_SECRET` (exact match to Apps Script FEEDBACK_SECRET), scoped to Preview initially. Run the bound script's setup once to initialize the Feedback tab. Keep the sheet private and do not expose the secret in client code or Git. A Redis atomic limiter uses the Vercel IP, membership ID where applicable, and shared global cap (3 feedback/IP/hour, 8/IP/day; 8 questions/IP/hour, 5/membership/day; max 40 submissions/day per environment, rolling windows). Storage or mail errors fail closed; Sheets must return JSON {ok:true}; no Gmail fallback or automatic retry for feedback. Gmail acceptance means submitted, not guaranteed delivered. No message contents logged; questions are retained in the destination mailbox and feedback in the private sheet. Real inbox delivery, sheet writes and mobile rendering still need QA. Test `node tools/test-contact.mjs` (mock Gmail and Apps Script; no real submissions).


### Owner-only master pass (Preview)

Set `SUMMITS_MASTER_CODE` to the separately supplied secret and `SUMMITS_MASTER_OWNER_EMAIL` to the approved Google account in server-side deployment environment variables. Never put either value into browser code, the repository, or the legacy `PREMIUM_DISCOUNT_CODES` map. After setting both, redeploy the Preview environment and redeem the master code in Premium using Google sign-in. Only an authoritative matching Google identity can receive the owner master grant. Existing lifetime owners may redeem again to enable the owner tools. The completed Learning preview uses fictional, ephemeral data and SAMPLE-marked exports; genuine awards remain evidence-gated. The owner pass also allows early theme claims without awarding mastery. Do not promote to production until live OAuth and owner access have been verified.
