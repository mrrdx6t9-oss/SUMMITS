import React from "react";
import fieldPhotos from "./fieldPhotos.json";
export const seasons = ["spring", "summer", "autumn", "winter"];
const captions = {
  vol: "Volcanic eruption",
  bio: "Misty mountain forest",
  cave: "Limestone cavern",
  astro: "Milky Way over mountains",
  trees: "Sunlight on the forest floor",
  tahr: "Himalayan tahr",
  leopard: "Snow leopard",
  goose: "Bar-headed geese",
  glacier: "Crevasses in glacial ice",
  everest: "The Himalayan skyline",
  bat: "A bat at rest",
  spring: "First flowers beside a mountain stream",
  summer: "An alpine lake in the high country",
  autumn: "Autumn colour across the forest canopy",
  winter: "Snow on the summit ridge",
};
const fullWidths = { spring: 1300, summer: 1300, autumn: 1300, winter: 1300, trees: 1000, tahr: 1000, leopard: 1000, goose: 1000, glacier: 1000, everest: 1300, bat: 1000 };
const photoSet = (name) => `./art/${name}-mobile.webp 640w, ./art/${name}.webp ${fullWidths[name]}w`;
export function Plate({ name, no }) {
  return (
    <figure className={"plate " + name}>
      <img
        src={"./art/" + name + ".webp"}
        srcSet={photoSet(name)}
        sizes="(max-width: 680px) 90vw, 55vw"
        alt={captions[name]}
        loading="lazy"
        decoding="async"
      />
      <figcaption>
        {no && <b>0{no} / 04</b>}
        {captions[name]}
      </figcaption>
    </figure>
  );
}
export function SeasonDial({ season, choose, playing, play }) {
  return (
    <div className="dial">
      <button aria-label={seasons[season] + " – next season"} onClick={() => choose((season + 1) % 4)}>
        <span key={season} className={playing ? "running" : ""} />
        {seasons[season]} ↗
      </button>
      <button
        aria-label={playing ? "Pause seasons" : "Play seasons"}
        onClick={() => play(!playing)}
      >
        {playing ? "Ⅱ" : "▶"}
      </button>
    </div>
  );
}
export function Year(props) {
  return (
    <section className="year" aria-label="Four seasons">
      {seasons.map((name, i) => (
        <button
          key={name}
          aria-pressed={props.season === i}
          onClick={() => props.choose(i)}
        >
          <img
            alt=""
            src={"./art/" + name + ".webp"}
            srcSet={photoSet(name)}
            sizes="(max-width: 680px) 50vw, 45vw"
            loading="lazy"
            decoding="async"
          />
          <span>
            <small aria-hidden="true">0{i + 1}</small>
            {name}
          </span>
        </button>
      ))}
    </section>
  );
}
const coverAuthors = { vol: "Izabela Kraus", bio: "Laura Chouette", cave: "Tim Raderschad", astro: "Sreehari Devadas" };
const credits = {
  vol: "https://unsplash.com/photos/a-volcano-erupts-lava-as-the-sun-sets-YAZu3byNhlY",
  bio: "https://unsplash.com/photos/dark-misty-mountains-covered-in-pine-trees-Z5ygexMxBzw",
  cave: "https://unsplash.com/photos/limestone-rock-formations-in-cave-nClxKzCIGIs",
  astro: "https://unsplash.com/photos/the-milky-way-galaxy-above-a-dark-mountain-landscape-KRW6npVtr2s",
  autumn:
    "https://unsplash.com/photos/autumn-forest-with-a-mountain-in-the-background-uQr4UIYM07Q",
  leopard:
    "https://unsplash.com/photos/snow-leopard-walking-on-snowy-ground-RmBzZVlLK7E",
  winter:
    "https://unsplash.com/photos/snowy-mountain-peak-under-a-clear-blue-sky-l6x954tJsaA",
  goose:
    "https://unsplash.com/photos/a-flock-of-bar-headed-geese-standing-in-a-grassy-field-ftw_ZgE-3_I",
  tahr: "https://unsplash.com/photos/white-and-grey-goats-on-rock-_8QsyQkUACE",
  summer:
    "https://unsplash.com/photos/mountain-lake-surrounded-by-rocky-terrain-V43Mnktn09U",
  glacier:
    "https://unsplash.com/photos/glacier-with-deep-blue-crevasses-JmkwFahBIMQ",
  spring:
    "https://unsplash.com/photos/mountain-stream-in-green-valley-Mz9s6421Lb8",
  trees:
    "https://unsplash.com/photos/sunlight-filtering-through-a-dense-pine-forest-canopy-o36Q51fY8HM",
  everest: "https://unsplash.com/photos/mt-everest-izOae89oonk",
  bat: "https://unsplash.com/photos/a-bat-hangs-from-a-rock-wall-in-darkness-28gIbWVnNSw",
};
export function PhotoCredits({ page }) {
  const keys = [
    seasons,
    ["vol", "glacier"],
    ["bio", "cave", "trees", "tahr", "leopard", "goose", "bat"],
    ["astro"],
  ][page];
  if (!keys.length) return null;
  return (
    <details>
      <summary>Photography credits</summary>
      {keys.map((k) => (
        <a key={k} href={credits[k]} target="_blank" rel="noreferrer">
          {captions[k]} · {coverAuthors[k] ? coverAuthors[k] + " / " : ""}Unsplash ↗
        </a>
      ))}
      <a href="https://unsplash.com/license">Unsplash License ↗</a>
    </details>
  );
}


export function FieldGallery({ group }) {
  const wildlife = group === "wildlife";
  return (
    <section className="section field-gallery" aria-label={wildlife ? "Sikkim biodiversity photographs" : "Sikkim landscape photographs"}>
      <small>{wildlife ? "Field notes / Flora and fauna" : "Field notes / Eastern Himalaya"}</small>
      <h2>{wildlife ? "Life in " : "A glimpse of "}<em>Sikkim.</em></h2>
      <div className={"field-grid " + group}>
        {fieldPhotos.filter(photo => photo.group === group).map(photo => (
          <figure className="field-card" key={photo.id}>
            <img
              src={`./field-notes/${photo.id}.webp`}
              srcSet={`./field-notes/${photo.id}-sm.webp 640w, ./field-notes/${photo.id}.webp ${photo.width}w` + (photo.fullWidth ? `, ./field-notes/${photo.id}-4k.webp ${photo.fullWidth}w` : "")}
              sizes="(max-width: 680px) 90vw, 45vw"
              alt={photo.caption}
              width={photo.width}
              height={photo.height}
              loading="lazy"
              decoding="async"
            />
            <figcaption>
              {photo.caption}
              <small><a href={photo.url} target="_blank" rel="noreferrer">{photo.author} / Wikimedia Commons</a> · <a href={photo.terms} target="_blank" rel="noreferrer">{photo.license}</a> · Resized, WebP; display cropped</small>
              {photo.fullWidth && <a className="full-photo" href={`./field-notes/${photo.id}-4k.webp`} target="_blank" rel="noreferrer">View full photo ({photo.fullWidth.toLocaleString("en-US")} × {photo.fullHeight.toLocaleString("en-US")}) ↗</a>}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
