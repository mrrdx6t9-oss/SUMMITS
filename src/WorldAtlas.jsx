import React from "react";
import photographs from "./worldPhotos.json";
import { formationExamples, mountainRegions } from "./worldData";
import { time } from "./data";

const photos = Object.fromEntries(photographs.map(photo => [photo.id, photo]));

function WorldPhoto({ id, caption, className = "", sizes = "(max-width: 800px) 90vw, 44vw" }) {
  const photo = photos[id];
  const base = `./world/${id}`;
  return (
    <figure className={"world-photo " + className}>
      <img
        src={base + "-md.webp"}
        srcSet={`${base}-sm.webp 640w, ${base}-md.webp 1440w, ${base}.webp ${photo.width}w`}
        sizes={sizes}
        width={photo.width}
        height={photo.height}
        alt={caption}
        loading="lazy"
        decoding="async"
      />
      <figcaption>
        <span>{caption}</span>
        <div className="world-credit">
          <a href={photo.url} target="_blank" rel="noreferrer">{photo.author} / Wikimedia Commons</a>
          <span> · </span>
          <a href={photo.terms} target="_blank" rel="noreferrer">{photo.license}</a>
          <span> · Resized WebP{photo.crop ? "; source cropped" : "; display cropped"}</span>
        </div>
        <a className="full-photo" href={base + ".webp"} target="_blank" rel="noreferrer">
          View full photo ({photo.width.toLocaleString("en-US")} × {photo.height.toLocaleString("en-US")}) ↗
        </a>
      </figcaption>
    </figure>
  );
}

export function FormationRails({ Block }) {
  return formationExamples.map((example, i) => (
    <section
      key={example.id}
      id={"formation-" + example.id}
      className={"section history formation-rail" + (i % 2 ? " rail-reversed" : "")}
      aria-labelledby={"formation-heading-" + example.id}
    >
      <div className="rail-intro">
        <small>{String(i + 2).padStart(2, "0")} / {example.type}</small>
        <h2 id={"formation-heading-" + example.id}>{example.title}<br/><em>{example.emphasis}</em></h2>
        <WorldPhoto id={example.photo} caption={example.caption} className={example.photo === "ojos" ? "volcano-photo" : ""} />
        <div className="summit-fact">
          <span className="summit-height">{example.elevation}</span>
          <div><strong>{example.name}</strong><p>{example.location}</p></div>
        </div>
        <p className="summit-distinction"><a href={example.source} target="_blank" rel="noreferrer">{example.distinction} ↗</a></p>
        <p className="summit-summary">{example.summary}</p>
      </div>
      <div className="rail-steps">
        {(example.steps || time).map((item, index) => (
          <div className="era reveal" key={index}><Block item={item} /></div>
        ))}
      </div>
    </section>
  ));
}

export function WorldHabitats() {
  return (
    <section className="section world-habitats" aria-labelledby="world-habitats-heading">
      <small>02 / Mountain biodiversity</small>
      <h2 id="world-habitats-heading">Life across <em>continents.</em></h2>
      <p>Explore six representative mountain regions. Each has its own climate, habitat and communities of plants and animals.</p>
      <div className="world-grid">
        {mountainRegions.map(region => (
          <article className="world-card reveal" key={region.photo} aria-label={region.name}>
            <WorldPhoto id={region.photo} caption={region.caption} />
            <div className="world-card-copy">
              <small>{region.continent} / {region.habitat}</small>
              <h3>{region.name}</h3>
              <p>{region.description}</p>
              <a className="region-source" href={region.source} target="_blank" rel="noreferrer">{region.sourceName} ↗</a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
