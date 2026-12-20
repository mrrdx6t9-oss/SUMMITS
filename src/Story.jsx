import React, { useState, useRef, useLayoutEffect } from "react";
import { animateStory } from "./motion";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { formats, time, zones, cave } from "./data";
const titles = [
  null,
  ["Born of", "pressure.", "Plates   /   Pressure   /   Time", "vol"],
  ["Wild, at", "every height.", "Forest   /   Alpine   /   Underground", "bio"],
  ["Made to", "explore.", "Ritam Bag   /   Creative developer", "astro"],
];
function Landscape({ name }) {
  return (
    <img
      fetchPriority={name === "cave" ? "low" : "high"}
      src={"./art/" + name + ".webp"}
      srcSet={"./art/" + name + "-sm.webp 960w, ./art/" + name + ".webp 2560w"}
      sizes="100vw"
      alt=""
      loading="lazy"
      decoding="async"
    />
  );
}
function Block({ item }) {
  const [tag, heading, para, ref] = item;
  return (
    <div className="copy">
      <small>{tag}</small>
      <h3>{heading}</h3>
      <p>
        {para} <sup>[{ref}]</sup>
      </p>
    </div>
  );
}
function CrossSection({ mode, p }) {
  const [growth, draw] = useState(1);
  useLayoutEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame;
    const start = performance.now();
    function tick(now) {
      const t = Math.max(0, Math.min(1, (now - start) / 700));
      draw(1 - (1 - t) ** 3);
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    tick(start);
    return () => cancelAnimationFrame(frame);
  }, [mode]);
  p *= growth;
  const path = (depth) => {
    let d = "";
    for (let j = 0; j <= 180; j++) {
      const x = j * 4,
        r = (x - 360) / 360,
        abs = Math.abs(r);
      const y =
        207 +
        depth +
        Math.sin(r * 14) * 3 -
        p *
          [
            (110 + Math.cos(r * 16) * 43) * Math.exp(-r * r * 5),
            abs < 0.34 + depth * 0.0009 ? 80 : -12,
            Math.max(0, 1 - abs * 1.62) * Math.max(0, 152 - depth * 0.9) -
              (abs < 0.065 ? 18 : 0),
            Math.exp(-r * r * 5) * 125,
          ][mode];
      d += (j ? "L" : "M") + x + " " + y.toFixed(1);
    }
    return d;
  };
  return (
    <svg
      className="diagram"
      viewBox="0 0 720 410"
      role="img"
      aria-label={formats[mode][0] + " mountain cross section"}
    >
      <defs>
        <linearGradient id="lava" x2="0" y2="1">
          <stop stopColor="#ffbd62" />
          <stop offset="1" stopColor="#f43408" />
        </linearGradient>
      </defs>
      {[0, 1, 2, 3, 4, 5, 6].map((v) => (
        <path
          key={v}
          d={path(v * 28) + " V402 H0 Z"}
          fill={
            [
              "#934626",
              "#73371f",
              "#522918",
              "#371f19",
              "#452018",
              "#381911",
              "#251510",
            ][v]
          }
          stroke={v ? "#c96c4377" : "#ffb347"}
          strokeWidth={v ? 1 : 3}
        />
      ))}
      {mode === 2 && (
        <path
          d={"M350 375L353 " + (210 - 134 * p) + "h14L370 375Z"}
          fill="url(#lava)"
        />
      )}
      {mode > 1 && (
        <ellipse
          cx="360"
          cy="352"
          rx={68 + 105 * p}
          ry={24 + (mode === 3 ? 88 : 12) * p}
          fill="url(#lava)"
        />
      )}
      {[1, -1].map((s) => (
        <g key={s} transform={"translate(360,0) scale(" + s + ",1)"}>
          <path
            d="M-289 93h86m-18-18 18 18-18 18"
            stroke="#ffb347"
            strokeWidth="3"
            fill="none"
            transform={
              mode === 1
                ? "rotate(180 -245 93)"
                : mode > 1
                  ? "translate(-120 -90) rotate(-90)"
                  : "translate(" + p * 38 + " 0)"
            }
          />
        </g>
      ))}
    </svg>
  );
}
function Formation({ reduced }) {
  const [mode, set] = useState(0),
    [p, progress] = useState(1);
  const ref = useRef();
  useLayoutEffect(() => {
    if (reduced) {
      progress(1);
      return;
    }
    const tr = ScrollTrigger.create({
      trigger: ref.current,
      start: "top 86%",
      end: "center 50%",
      onUpdate: (self) => progress(0.08 + self.progress * 0.92),
    });
    return () => tr.kill();
  }, [reduced]);
  return (
    <>
      <section className="section" ref={ref}>
        <small>01 / Mountain building</small>
        <h2>
          Four ways <em>up.</em>
        </h2>
        <p>
          Orogeny means mountain building. Some ranges rise as moving plates
          squeeze the crust. Others grow where the crust stretches or where
          molten rock finds a way up. These processes can overlap.
        </p>
        <div className="tabs">
          {formats.map(([name], i) => (
            <button key={name} aria-pressed={mode === i} onClick={() => set(i)}>
              {name}
            </button>
          ))}
        </div>
        <div className="cutaway">
          <div>
            <CrossSection mode={mode} p={p} />
            <small>Fig. 0{mode + 1} &nbsp; / &nbsp; Schematic section</small>
          </div>
          <Block item={formats[mode]} />
        </div>
      </section>
      <section className="section history">
        <div>
          <small>02 / A geological timeline</small>
          <h2>
            The making of
            <br />
            <em>the Himalaya.</em>
          </h2>
        </div>
        <div>
          {time.map((item, i) => (
            <div className="era reveal" key={i}>
              <Block item={item} />
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
function Cave({ reduced }) {
  const ref = useRef(),
    [stage, set] = useState(0);
  useLayoutEffect(() => {
    if (reduced) return;
    const tr = ScrollTrigger.create({
      trigger: ref.current,
      start: "top top",
      end: "bottom bottom",
      onUpdate: ({ progress }) => {
        ref.current.style.setProperty("--descent", progress);
        set(Math.min(3, Math.floor(progress * 4)));
      },
    });
    return () => tr.kill();
  }, [reduced]);
  return (
    <section ref={ref} className={"cave " + (reduced ? "still" : "")}>
      <div className="chamber">
        <div className="wall">
          <Landscape name="cave" />
        </div>
        <div className="ceiling">
          <svg
            viewBox="0 0 1000 240"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {Array.from({ length: 42 }, (_, i) => (
              <path
                key={i}
                d={
                  "M" +
                  (i * 25 - 36) +
                  " 0l40 " +
                  (57 +
                    Math.sin(i * 71) * 36 +
                    Math.cos(i * 39) * 23 +
                    (i % 5 === 0 ? 83 : 0)) +
                  " 30 -220Z"
                }
                fill={i % 3 ? "#05080a" : "#0a1818"}
              />
            ))}
          </svg>
        </div>
        <div className="bats" style={{ opacity: stage < 2 ? 1 : 0 }}>
          {[0, 1, 2, 3, 4].map((i) => (
            <svg
              viewBox="0 0 100 42"
              aria-hidden="true"
              key={i}
              style={{
                left: i * 17 + "%",
                top: Math.sin(i * 21) * 48 + "px",
                animationDelay: -i * 0.34 + "s",
              }}
            >
              <path d="M0 0Q25 0 44 18L45 10L50 16L55 10L56 18Q74 0 100 0Q87 8 91 24Q78 20 76 32Q63 25 50 42Q37 25 24 32Q22 20 9 24Q13 8 0 0" />
            </svg>
          ))}
        </div>
        <div
          className="shoal"
          style={{ opacity: stage === 3 || reduced ? 1 : 0 }}
        >
          {[0, 1, 2].map((j) => (
            <svg
              key={j}
              viewBox="0 0 110 38"
              style={{ animationDelay: -j * 3 + "s" }}
              aria-label="Blind cavefish"
              role="img"
            >
              <path
                fill="currentColor"
                d="M1 19 Q14 5 39 8 L58 0 54 10 Q68 13 84 16 L106 3 102 18 106 32 84 21 Q58 22 45 27 L29 35 31 28 Q8 29 1 19Z"
              />
            </svg>
          ))}
        </div>
        <div className="spelunk">
          <small>02 &nbsp; / &nbsp; Cave exploration</small>
          {reduced ? (
            cave.map((item) => <Block item={item} key={item[0]} />)
          ) : (
            <div key={stage} aria-live="polite">
              <Block item={cave[stage]} />
            </div>
          )}
          {!reduced && (
            <div className="depth">
              <span>0{stage + 1} / 04</span>
              <i />
              {stage < 3 ? "Scroll to descend ↓" : "Return to daylight ↓"}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
function Biodiversity({ reduced }) {
  return (
    <>
      <section className="section habitats">
        <small>01 / Altitude zones</small>
        <h2>
          Above the <em>trees.</em>
        </h2>
        <p>
          Follow a composite mountain transect. Latitude, slope and local
          climate change where each zone begins. These species live in different
          ranges.
        </p>
        {zones.map((item, i) => (
          <div key={item[0]} className="zone reveal">
            <div className="contours">
              <svg viewBox="0 0 330 150" aria-hidden="true">
                {Array.from({ length: 23 }, (_, j) => (
                  <path
                    key={j}
                    d={Array.from(
                      { length: 111 },
                      (_, x) =>
                        (x ? "L" : "M") +
                        3 * x +
                        " " +
                        (142 -
                          j * 3 -
                          (32 + i * 13) *
                            Math.exp(
                              -Math.pow((x - 45 - j * 0.77 + i * 4) / 24, 2),
                            ) +
                          Math.sin(0.21 * x + i + j * 0.09) * 5 +
                          Math.sin(x * 0.08 - j * 0.1) * 7),
                    ).join(" ")}
                    stroke="currentColor"
                    opacity={0.26 + j * 0.025}
                    fill="none"
                  />
                ))}
              </svg>
            </div>
            <Block item={item} />
          </div>
        ))}
      </section>
      <Cave reduced={reduced} />
    </>
  );
}
function About() {
  return (
    <section className="section person">
      <div className="portrait" aria-label="Portrait placeholder">
        RB
      </div>
      <div>
        <small>About the creator</small>
        <h2>
          Ritam <em>Bag</em>
        </h2>
        <p>
          I’m a second-year B.Tech student in Computer Science and Engineering
          at NIT Sikkim. I build games in Unity and make interactive experiences
          for the web.
        </p>
        <p>
          For SUMMITS, I wanted a landscape you could play with. Each peak opens
          a field note. A scroll takes you from sunlight to the floor of a cave.
        </p>
        <p>I also run two YouTube channels.</p>
        {["My Bingo Book", "Soul Creator"].map((name) => (
          <div className="channel" key={name}>
            {name}
            <small>Link coming soon</small>
          </div>
        ))}
        <p className="note">
          Profile supplied by Ritam. The links below cover the department and
          the Himalayan setting.
        </p>
      </div>
    </section>
  );
}
export function Story({ page, reduced, scrollTo }) {
  const [first, second, label, img] = titles[page];
  const main = useRef();
  useLayoutEffect(() => {
    if (!reduced) return animateStory();
  }, [page, reduced]);
  return (
    <>
      <section className="cover">
        <Landscape name={img} />
        <div className="headline">
          <small className="kicker">{label}</small>
          <h1>
            {first}
            <br />
            <em>{second}</em>
          </h1>
        </div>
        <div className="controls">
          <button className="scroll" onClick={() => scrollTo(main.current)}>
            <span>↓</span>Scroll to explore
          </button>
          <small>0{page + 1} &nbsp; / &nbsp; 04</small>
        </div>
      </section>
      <div ref={main}>
        {page === 1 ? (
          <Formation reduced={reduced} />
        ) : page === 2 ? (
          <Biodiversity reduced={reduced} />
        ) : (
          <About />
        )}
      </div>
    </>
  );
}
