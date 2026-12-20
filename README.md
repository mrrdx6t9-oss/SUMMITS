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
- **#about** — Replace the RB monogram and channel placeholders in `src/Story.jsx` when a portrait and verified channel URLs are ready.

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
