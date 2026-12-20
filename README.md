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


## Four Seasons Learning — development preview

The Learning panel now contains a manual four-season selector, 24 authored lessons (six per season), one explanatory quiz per lesson, four conceptual geology diagrams, a searchable field guide containing ten mountains and seven wildlife/flora entries, and a revision notebook. Lessons and completion/bookmark/review state are independent of the decorative site season timer. The original practice and generated quiz tools remain available under Practice. Course progress is local to the device, not tied to an account. The original whole-site timed access gate and code tiers are unchanged.

Course sources are linked beside the relevant lesson and images retain the atlas credits. The seasonal framing is not a universal calendar for all mountains. The diagrams are illustrative, not to scale, and are not field safety guidance.

The offline edition shares the same course UI and content but deliberately has no online Pebble, Firecrawl, entitlement API, or network requirement; learners may open external citations in a browser. It is a separate build, not a public production website route.

```sh
npm ci
npm test
npm run build
npm run build:offline
```

The offline content is generated under `offline-dist/` with local fonts, photos and scripts. Run the browser tests against the built output with installed Playwright, optionally setting `CHROMIUM_BIN`, `PLAYWRIGHT_MODULE`, and `AXE_MODULE`:

```sh
node tools/test-course-browser.mjs
node tools/test-pebble-browser.mjs
```

### Free Android and Windows test applications

The `Offline Learning build verification` workflow builds an Android debug APK and a Windows NSIS EXE on their appropriate hosted runners, then attempts an emulator/Windows installation and launch smoke test. The downloadable CI artifacts are test-only and unsigned for release; do **not** link them as production installers until the runner logs and real device/install checks pass, ownership/signing are configured, and the owner approves publication. Downloads must remain free.

For manual Android builds, install JDK 17, Gradle 8.9 and Android SDK 35. From the repository root, build the offline site, copy the contents of `offline-dist` into `apps/android/app/src/main/assets`, then run `gradle -p apps/android assembleDebug`. Test with `adb install -r apps/android/app/build/outputs/apk/debug/app-debug.apk`, launch SUMMITS Learning, disable connectivity, verify seasonal lessons, photos, quiz results, bookmarks and day/night mode, close and reopen. Release signing is a separate owner-controlled step.

For Windows, copy the offline site into `apps/windows/site`. Run `npm ci --prefix apps/windows` and `npm run build --prefix apps/windows` on Windows. Install the generated EXE on a test machine and verify launch, offline operation, resizing, progress persistence and clean uninstall. Do not publish unsigned builds as trusted release installers.

### Release gate

Preview tests with the project's real configured Gemini and Redis services are still mandatory. Test a successful conversation, malformed and temporarily unavailable service handling, trial expiry and code redemption without exposing any real code or credential. Verify images, seasonal switching, day/night mode, reduced motion and keyboard navigation in the Vercel preview. Never merge or deploy to production without owner approval.
