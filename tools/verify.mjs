import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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
console.log(
  "Verified 10 heights, matching source labels, 2 sets of coordinates, 10 ridge profiles and 52 local WebPs.",
);
