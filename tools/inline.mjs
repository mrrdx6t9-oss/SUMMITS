// Inline the small shared stylesheet so the first mountain can paint without another round trip.
import { readFileSync, writeFileSync } from "node:fs";
const html = readFileSync("dist/index.html", "utf8");
writeFileSync(
  "dist/index.html",
  html.replace(
    /<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g,
    (_, path) => {
      const css = readFileSync("dist/" + path, "utf8").replaceAll(
        "url(./",
        "url(./assets/",
      );
      return "<style>" + css + "</style>";
    },
  ),
);
