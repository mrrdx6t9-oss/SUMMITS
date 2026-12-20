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

Open the local URL printed by Vite. For a production check, run `npm run build` and then `npm run preview`. The static output is in `dist`. No API keys or database are needed.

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

The About and Biodiversity chapters contain locally served WebP copies (full and 640px variants) of five Wikimedia Commons photographs. Every card links its creator, source and license; originals were resized and converted to WebP, and the layout crops them for display. The copies retain the source license.

- [Red panda resting in a Sikkim forest](https://commons.wikimedia.org/wiki/File:A_Red_Panda.jpg) — Tej Patel / [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0)
- [Gurudongmar Lake, North Sikkim](https://commons.wikimedia.org/wiki/File:Gurudongmar.Lake.jpg) — StoriesofKabeera / [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0)
- [Himalayan monal in flight, Pangolakha Wildlife Sanctuary](https://commons.wikimedia.org/wiki/File:HIMALAYAN_MONAL.jpg) — ARIJITSEN / [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0)
- [Rhododendrons in Yumthang Valley, North Sikkim](https://commons.wikimedia.org/wiki/File:Rhododendron_Sikkim.jpg) — Schwiki / [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0)
- [Misty morning in Yumthang Valley, Sikkim](https://commons.wikimedia.org/wiki/File:Yumthung_valley%2C_Sikkim.jpg) — Ujwala Bhat / [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0)
