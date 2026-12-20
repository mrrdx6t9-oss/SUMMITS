import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { formationExamples, mountainRegions } from "../src/worldData.js";
import {
  peaks,
  sources,
  pages,
  coordinates,
  smallCoordinates,
} from "../src/data.js";
assert.equal(pages.length, 4);
assert.equal(sources.length, pages.length);
assert.deepEqual(
  peaks.map((p) => p.height).reverse(),
  [1345, 2228, 3776, 4806, 5895, 6190, 6961, 8586, 8611, 8849],
);
for (const list of sources) {
  assert.ok(list.length);
  for (const [title, url] of list) {
    assert.ok(title);
    assert.equal(new URL(url).protocol, "https:");
  }
}
const ridges = JSON.parse(readFileSync("src/ridges.json", "utf8"));
for (const [i, peak] of peaks.entries()) {
  assert.ok(sources[0][peak.ref - 1][0].includes(peak.name), peak.name);
  assert.equal(ridges[i].length, 512);
  assert.ok(ridges[i][256] < 3);
  for (const coords of [coordinates, smallCoordinates]) {
    assert.ok(coords[i].every((n) => n > 0 && n < 1));
    if (i) assert.ok(coords[i][1] > coords[i - 1][1]);
  }
}
for (const id of [
  ...peaks.map((p) => p.i),
  "dawn",
  "bio",
  "vol",
  "cave",
  "astro",
]) {
  for (const size of ["", "-sm"]) {
    const image = readFileSync("public/art/" + id + size + ".webp");
    assert.equal(image.toString("ascii", 8, 12), "WEBP");
    assert.equal(image.readUInt32LE(4) + 8, image.length);
  }
}
for (const id of [
  "ritam",
  "summer",
  "spring",
  "autumn",
  "winter",
  "leopard",
  "goose",
  "trees",
  "tahr",
  "bat",
  "everest",
  "glacier",
]) {
  const image = readFileSync("public/art/" + id + ".webp");
  assert.equal(image.toString("ascii", 8, 12), "WEBP");
  assert.equal(image.readUInt32LE(4) + 8, image.length);
}
const photos = JSON.parse(readFileSync("src/peakPhotos.json", "utf8"));
for (const peak of peaks) {
  const photo = photos[peak.name];
  assert.equal(photo.src, "./peaks/" + peak.i + ".webp");
  assert.equal(new URL(photo.url).hostname, "commons.wikimedia.org");
  const image = readFileSync("public/" + photo.src);
  assert.equal(image.toString("ascii", 8, 12), "WEBP");
  assert.equal(image.readUInt32LE(4) + 8, image.length);
}
const fields = JSON.parse(readFileSync("src/fieldPhotos.json", "utf8"));
assert.equal(fields.filter(p => p.group === "landscape").length, 2);
assert.equal(fields.filter(p => p.group === "wildlife").length, 3);
for (const photo of fields) {
  assert.ok(photo.author && photo.caption && photo.license && photo.width >= 900);
  assert.equal(new URL(photo.url).hostname, "commons.wikimedia.org");
  assert.equal(new URL(photo.terms).hostname, "creativecommons.org");
  for (const suffix of ["", "-sm"]) verifyWebp("public/field-notes/" + photo.id + suffix + ".webp");
}
function verifyWebp(path) {
  const image = readFileSync(path);
  assert.equal(image.toString("ascii", 8, 12), "WEBP");
  assert.equal(image.readUInt32LE(4) + 8, image.length);
}
for (const name of ["spring", "summer", "autumn", "winter", "trees", "tahr", "leopard", "goose", "glacier", "everest", "bat"]) {
  verifyWebp("public/art/" + name + "-mobile.webp");
}
for (const photo of Object.values(photos)) {
  assert.ok(photo.author && photo.license);
  if (photo.terms) assert.equal(new URL(photo.terms).hostname, "creativecommons.org");
}
const worldPhotos = JSON.parse(readFileSync("src/worldPhotos.json", "utf8"));
assert.deepEqual(formationExamples.map(x => x.id), ["fold", "block", "volcanic"]);
assert.equal(new Set(mountainRegions.map(r => r.continent)).size, 6);
assert.equal(worldPhotos.length, 9);
for (const example of [...formationExamples, ...mountainRegions]) {
  assert.ok(worldPhotos.some(p => p.id === example.photo));
  assert.equal(new URL(example.source).protocol, "https:");
}
for (const photo of worldPhotos) {
  assert.ok(photo.author && photo.license && photo.width === 3840 && photo.height > 1000);
  assert.equal(new URL(photo.url).hostname, "commons.wikimedia.org");
  assert.equal(new URL(photo.terms).hostname, "creativecommons.org");
  for (const suffix of ["", "-sm", "-md"]) verifyWebp("public/world/" + photo.id + suffix + ".webp");
}
for (const id of ["vol", "bio", "cave", "astro"]) verifyWebp("public/art/" + id + "-xl.webp");
for (const photo of fields.filter(p => p.fullWidth)) {
  assert.equal(photo.fullWidth, 3840);
  verifyWebp("public/field-notes/" + photo.id + "-4k.webp");
}
console.log("Verified 10 heights, 10 ridge profiles, 3 summit formation rails, 6 world regions, 106 WebPs and photo metadata.");
