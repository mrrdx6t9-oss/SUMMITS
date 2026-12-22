import peakPhotos from "./peakPhotos.json";
import React, { useState, useEffect, useRef, useLayoutEffect } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/cormorant-garamond/latin-400.css";
import "@fontsource/cormorant-garamond/latin-400-italic.css";
import "@fontsource/space-grotesk/latin-400.css";
import "@fontsource/space-grotesk/latin-600.css";
import "@fontsource/jetbrains-mono/latin-400.css";
import "./styles.css";
import "./seasons.css";
import "./pebble.css";
import "./downloads.css";
import { AtlasMap } from "./AtlasMap";
import { TrialGate } from "./TrialGate";
import { Pebble, Crown } from "./Pebble";
import { seasons, SeasonDial, Year, PhotoCredits } from "./Seasons";
import { pages, peaks, coordinates, smallCoordinates, sources } from "./data";
import ridges from "./ridges.json";
import { useEffects, wind, Particles } from "./weather";
const Story = React.lazy(() =>
  import("./Story.jsx").then((m) => ({ default: m.Story })),
);

const two = (n) => String(n).padStart(2, "0");
const number = (n) => n.toLocaleString("en-US");
const getPage = () =>
  Math.max(
    0,
    pages.findIndex(
      (p) => p.toLowerCase() === location.hash.slice(1).toLowerCase(),
    ),
  );
function useQuery(q) {
  const [value, set] = useState(() => matchMedia(q).matches);
  useEffect(() => {
    let mq = matchMedia(q),
      update = () => set(mq.matches);
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [q]);
  return value;
}
function Header({ page, sound, setSound, go, day, toggleDay, openPremium, premium }) {
  const [menu, set] = useState(false);
  useEffect(() => {
    const esc = (e) => {
      if (e.key === "Escape") set(false);
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  return (
    <header className={menu ? "open" : ""}>
      <a
        className="logo"
        href="#home"
        onClick={() => {
          go(0);
          set(false);
        }}
      >
        <img src="./mark.svg" width="44" height="33" alt="" />
        SUMMITS
      </a>
      <nav aria-label="Chapters">
        {pages.map((name, i) => (
          <a
            key={name}
            href={"#" + name.toLowerCase()}
            aria-current={i === page ? "page" : undefined}
            onClick={() => {
              set(false);
              go(i);
            }}
          >
            {name}
          </a>
        ))}
        <button className={premium?"member-nav":"premium-nav"} onClick={()=>{set(false);openPremium("learning")}}>{!premium&&<Crown/>} Learning</button>
        <button className={premium?"member-nav":"premium-nav"} onClick={()=>{set(false);openPremium("tour")}}>{!premium&&<Crown/>} Tour</button>
      </nav>
      <div className="tools">
        <button
          className="sunSwitch"
          onClick={toggleDay}
          aria-label="Daylight"
          aria-pressed={day}
          title={day ? "Switch to night" : "Switch to daylight"}
        >
          <svg
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          >
            {day ? (
              <path d="M20 15A9 9 0 019 4a9 9 0 1011 11Z" />
            ) : (
              <>
                <circle cx="12" cy="12" r="4" />
                {Array.from({ length: 8 }, (_, i) => (
                  <path
                    key={i}
                    d="M12 2v2"
                    transform={"rotate(" + 45 * i + " 12 12)"}
                  />
                ))}
              </>
            )}
          </svg>
        </button>
        <button
          className="audio"
          aria-pressed={sound}
          onClick={() => {
            wind(!sound);
            setSound(!sound);
          }}
        >
          <span className="waves">
            {[5, 12, 19, 9, 15, 6].map((h) => (
              <i key={h} style={{ height: h, animationDelay: -h / 10 + "s" }} />
            ))}
          </span>
          Sound {sound ? "on" : "off"}
        </button>
      </div>
      <button
        className="menu"
        aria-label="Navigation menu"
        aria-expanded={menu}
        onClick={() => set(!menu)}
      >
        <i />
        <i />
      </button>
    </header>
  );
}
function Compass({onOpen,expanded}) {
  return (
    <button type="button" className="map-launch" onClick={onOpen} aria-label="Open SUMMITS map" aria-haspopup="dialog" aria-expanded={expanded} title="Open navigation map">
    <svg
      className="compass"
      viewBox="-50 -50 100 100"
      aria-hidden="true" focusable="false"
    >
      <text fill="white" x="0" y="-36" textAnchor="middle" fontSize="12">
        N
      </text>
      {Array.from({ length: 59 }, (_, i) => (
        <path
          key={i}
          d={"M0 -39V" + (i % 5 === 4 ? "-31" : "-36")}
          stroke="white"
          strokeOpacity={i % 5 === 4 ? 1 : 0.57}
          transform={"rotate(" + 6 * (i + 1) + ")"}
        />
      ))}
      <g transform="rotate(28)">
        <path fill="#ffb86b" d="M0-26 6 3 0 0-6 3Z" />
        <path fill="white" d="M0 26 6-2 0 1-6-2Z" />
      </g>
    </svg>
    <small aria-hidden="true">MAP</small>
    </button>
  );
}
function Detail({ selected, set }) {
  const dialog = useRef();
  useEffect(() => {
    const d = dialog.current;
    d.showModal();
    document.documentElement.classList.add("locked");
    return () => {
      d.close();
      document.documentElement.classList.remove("locked");
    };
  }, []);
  const p = peaks[selected],
    photo = peakPhotos[p.name];
  useLayoutEffect(() => {
    dialog.current.scrollTop = 0;
  }, [selected]);
  return (
    <dialog
      ref={dialog}
      data-lenis-prevent
      onCancel={() => set(null)}
      onClick={(e) => {
        if (e.target === dialog.current) set(null);
      }}
      aria-labelledby="peak-name"
    >
      <article>
        <button
          className="close"
          aria-label="Close detail"
          onClick={() => set(null)}
        >
          ×
        </button>
        <figure className="profile">
          <img key={p.name} src={photo.src} alt={p.name} decoding="async" />
          <figcaption>
            <a href={photo.url} target="_blank" rel="noreferrer">
              {photo.author} / Wikimedia Commons ↗
            </a>
            <span>
              {photo.terms ? (
                <a href={photo.terms} target="_blank" rel="noreferrer">
                  {photo.license}
                </a>
              ) : (
                photo.license
              )}{" "}
              · Resized WebP; display cropped
            </span>
          </figcaption>
        </figure>
        <div className="inset">
          <small>
            PEAK {two(p.ref)} / 10 &nbsp; · &nbsp; {p.place}
          </small>
          <h2 id="peak-name">{p.name}</h2>
          <div className="measure">
            {number(p.height)} m &nbsp; / &nbsp; {p.range}
          </div>
          <p>{p.text}</p>
          <a
            className="citation"
            href={sources[0][p.ref - 1][1]}
            target="_blank"
            rel="noreferrer"
          >
            [{two(p.ref)}] Measurement source ↗
          </a>
          <div className="prev">
            <button onClick={() => set((selected + 1) % 10)}>← Previous</button>
            <button onClick={() => set((selected + 9) % 10)}>
              Next peak →
            </button>
          </div>
        </div>
      </article>
    </dialog>
  );
}
function Home({ reduced, scrollTo, sound, climate, openMap, mapOpen }) {
  const mobile = useQuery("(max-aspect-ratio: 1/1)"),
    coords = mobile ? smallCoordinates : coordinates;
  const [hover, setHover] = useState(null),
    [selected, set] = useState(null),
    [index, setIndex] = useState(false);
  const mountain = useRef(),
    indexRef = useRef();
  useEffect(() => {
    if (reduced) return;
    const node = mountain.current,
      layers = node.querySelectorAll(".layer,.point");
    let raf = 0,
      x = 0,
      y = 0,
      mx = 0,
      my = 0;
    function render() {
      x += (mx - x) * 0.08;
      y += (my - y) * 0.08;
      layers.forEach((l, j) => {
        const i = j % 10,
          a = (i + 2) * 1.7;
        l.style.transform =
          "translate3d(" +
          -x * a +
          "px," +
          (-y * a + Math.min(scrollY, innerHeight) * (0.25 - i * 0.023)) +
          "px,0)";
      });
      raf =
        Math.abs(x - mx) + Math.abs(y - my) > 0.003
          ? requestAnimationFrame(render)
          : 0;
    }
    const update = () => {
      if (!raf && scrollY < innerHeight * 1.1)
        raf = requestAnimationFrame(render);
    };
    const move = (e) => {
      mx = e.clientX / innerWidth - 0.5;
      my = e.clientY / innerHeight - 0.5;
      update();
    };
    node.addEventListener("pointermove", move);
    window.addEventListener("scroll", update);
    return () => {
      node.removeEventListener("pointermove", move);
      window.removeEventListener("scroll", update);
      cancelAnimationFrame(raf);
    };
  }, [reduced]);
  function locate(e) {
    if (e.pointerType === "touch") return;
    const els = mountain.current.querySelectorAll(".layer");
    for (let i = 9; i >= 0; i--) {
      const { x, y, width, height } = els[i].getBoundingClientRect();
      const u = (e.clientX - x) / width,
        v = (e.clientY - y) / height;
      if (u >= 0 && u < 1 && v >= 0 && ridges[i][Math.floor(u * 512)] < v * 900)
        return i;
    }
    return null;
  }
  function storm(e) {
    e.stopPropagation();
    wind(sound, true);
    window.dispatchEvent(new Event("storm"));
  }
  return (
    <>
      <section
        ref={mountain}
        className="atlas"
        aria-label="Interactive panorama"
        onPointerLeave={() => setHover(null)}
      >
        <div
          className="sky"
          style={{
            backgroundImage:
              "url(./art/dawn" + (mobile ? "-sm" : "") + ".webp)",
            backgroundSize: "100% 100%",
          }}
        />
        <div className="stars" />
        <div className="moon" />
        <div className="headline">
          <small className="kicker">Ten peaks &nbsp; / &nbsp; One planet</small>
          <h1>
            Above the
            <br />
            <em>ordinary.</em>
          </h1>
        </div>
        <div
          className="terrain"
          onPointerMove={(e) => {
            if (e.pointerType !== "touch") setHover(locate(e));
          }}
          onPointerLeave={() => setHover(null)}
          onClick={(e) => {
            const i = locate({
              ...e,
              pointerType: "mouse",
              clientX: e.clientX,
              clientY: e.clientY,
            });
            if (i != null) set(i);
          }}
        >
          {peaks.map(({ name, i }) => (
            <img
              draggable="false"
              key={name}
              className={"layer " + (hover === i ? "lit" : "")}
              style={{
                left: coords[i][0] * 100 + "%",
                top: coords[i][1] * 100 + "%",
              }}
              alt=""
              fetchPriority={i === 0 ? "high" : "auto"}
              src={"./art/" + i + (mobile ? "-sm" : "") + ".webp"}
            />
          ))}
        </div>
        <div className="fade" />
        {peaks.map(({ name, height, range, i }) => (
          <div
            key={name}
            className={"point p" + i + (hover === i ? " active" : "")}
            style={{
              left: coords[i][0] * 100 + "%",
              top: coords[i][1] * 100 + "%",
            }}
            onPointerEnter={() => setHover(i)}
            onPointerLeave={() => setHover(null)}
          >
            <button
              className="beacon"
              onClick={() => set(i)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              aria-label={
                "Explore " + name + ", " + number(height) + " metres, " + range
              }
            >
              <i />
            </button>
            {i === 0 ? (
              <button
                className="everest"
                onClick={storm}
                title="Listen to the summit wind"
                aria-description="Play summit wind"
              >
                <b>Everest</b>
                <span>8,849 m</span>
                {hover === 0 && <span>Himalaya</span>}
              </button>
            ) : (
              hover === i && (
                <div
                  className={
                    "tip " +
                    (coords[i][0] > 0.75
                      ? "right"
                      : coords[i][0] < 0.23
                        ? "left"
                        : "")
                  }
                >
                  <b>{name}</b>
                  {number(height)} m · {range}
                </div>
              )
            )}
          </div>
        ))}
        <SeasonDial {...climate} />
        <div className="controls">
          <button className="scroll" onClick={() => scrollTo(indexRef.current)}>
            <span>↓</span>Scroll to explore
          </button>
          <button
            className="peakbutton"
            onClick={() => scrollTo(indexRef.current)}
          >
            <svg
              width="20"
              height="18"
              viewBox="0 0 20 18"
              fill="none"
              stroke="currentColor"
            >
              <path d="M1 3h3m3 0h12M1 9h3m3 0h12M1 15h3m3 0h12" />
            </svg>{" "}
            Peak index
          </button>
          <Compass onOpen={openMap} expanded={mapOpen} />
        </div>
      </section>
      <Year {...climate} />
      <section className="section index" ref={indexRef}>
        <small>01 &nbsp; / &nbsp; Mountain atlas</small>
        <div className="split">
          <h2>
            Peak <em>index</em>
          </h2>
          <button className="sort" onClick={() => setIndex(!index)}>
            {index ? "↓ Highest first" : "↑ Lowest first"}
          </button>
        </div>
        <p>
          Summit elevations above sea level, rounded to the nearest metre. The
          illustrated ridges share an imagined horizon and are drawn for
          comparison, at different scales.
        </p>
        {(index ? peaks : peaks.slice().reverse()).map((p) => (
          <button className="row" key={p.name} onClick={() => set(p.i)}>
            <small>{two(p.ref)}</small>
            <strong>{p.name}</strong>
            <span className="range">
              {p.range}
              {p.i === 6 ? " · 2023 survey" : ""}
            </span>
            <span className="metres">{number(p.height)} m</span>
            <span>↗</span>
          </button>
        ))}
      </section>
      {selected !== null && <Detail selected={selected} set={set} />}
    </>
  );
}
function App({remaining,access,refresh,openPremium,freeLearningRequest}) {
  const [pebbleMode,setPebbleMode]=useState(null);
  const [mapOpen,setMapOpen]=useState(false);
  const previousFree=useRef(freeLearningRequest);
  useEffect(()=>{if(previousFree.current!==freeLearningRequest){previousFree.current=freeLearningRequest;setPebbleMode("learning");}},[freeLearningRequest]);
  const [page, setPage] = useState(getPage),
    [sound, setSound] = useState(false);
  useEffect(() => () => { wind(false); }, []);
  const reduced = useQuery("(prefers-reduced-motion: reduce)");
  const scrollTo = useEffects(page, reduced);
  const [day, setDay] = useState(
    () => localStorage.getItem("summits-light") === "day",
  );
  const [season, choose] = useState(0);
  const [playing, play] = useState(!reduced);
  useEffect(() => {
    if (reduced) play(false);
  }, [reduced]);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => choose((i) => (i + 1) % 4), 30000);
    return () => clearInterval(timer);
  }, [playing, season]);
  const climate = { season, choose, playing, play };
  const showPremium=mode=>{
    if(access.member?.active&&(mode==="learning"||mode==="tour")){setPebbleMode(mode);return;}
    setPebbleMode(null);openPremium({mode,season:seasons[season]});
  };
  const openPebble=mode=>{if(mode==="learning"||mode==="tour")showPremium(mode);else setPebbleMode(mode);};
  const goFromMap=name=>{
    const index=pages.indexOf(name);
    if(index<0)return;
    if(index===page)scrollTo(0);
    else location.hash=name.toLowerCase();
  };
  const next = (page + 1) % 4;
  useLayoutEffect(() => {
    history.scrollRestoration = "manual";
    const onHash = () => {
      setPage(getPage());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  useLayoutEffect(() => {
    document.title =
      page ? pages[page] + " | SUMMITS — Interactive Mountain Atlas" : "SUMMITS — Interactive Mountain Atlas by Ritam Bag";
    window.scrollTo(0, 0);
  }, [page]);
  return (
    <div
      className={"page theme" + page + (day ? " day" : " night")}
      data-season={seasons[season]}
    >
      <a
        className="skip"
        href="#content"
        onClick={(e) => {
          e.preventDefault();
          document.querySelector("main").focus();
        }}
      >
        Skip navigation
      </a>
      <Header
        day={day}
        toggleDay={() => {
          localStorage.setItem("summits-light", day ? "night" : "day");
          setDay(!day);
        }}
        page={page}
        openPremium={showPremium} premium={access.member?.active===true}
        sound={sound}
        setSound={setSound}
        go={(i) => {
          if (i === page) scrollTo(0);
        }}
      />
      <main id="content" tabIndex="-1" key={page}>
        {page === 0 ? (
          <Home climate={climate} openMap={()=>setMapOpen(true)} mapOpen={mapOpen} {...{ reduced, scrollTo, sound }} />
        ) : (
          <React.Suspense fallback={<div style={{ height: "100vh" }} />}>
            <Story climate={climate} member={access.member} onPremium={()=>showPremium("access")} {...{ page, reduced, scrollTo }} />
          </React.Suspense>
        )}
        {page===3&&<section className="section app-invite"><div><small>FOUR SEASONS / LEARNING</small><h2>Take the mountain with you.</h2><p>Continue your expedition on Android or Windows. The app download and offline field journal are free; online learning keeps your existing access plan.</p><a href="/downloads.html">Explore downloads ↗</a></div><img src="/app-icons/icon-512.png" alt="Four Seasons app icon" width="180" height="180" loading="lazy"/></section>}
        <section className="section refs">
          <h2>Sources</h2>
          {sources[page].map(([title, url], i) => (
            <a href={url} target="_blank" rel="noreferrer" key={url}>
              <small>[{two(i + 1)}]</small>
              <span>{title}</span>↗
            </a>
          ))}
          <PhotoCredits page={page} />
        </section>
        <footer>
          <small>Next chapter &nbsp; / &nbsp; {two(next + 1)}</small>
          <a href={"#" + pages[next].toLowerCase()}>
            {pages[next]} <em>→</em>
          </a>
          <p className="atlas-public-guide"><a href="/discover.html">Read the public mountain guide ↗</a> — mountains, geology, biodiversity and learning resources.</p>
          <div>
            SUMMITS &nbsp; / &nbsp; RITAM
            <button onClick={() => scrollTo(0)}>Back to top ↑</button>
          </div>
        </footer>
      </main>
      {mapOpen&&<AtlasMap climate={climate} member={access.member?.active===true} onClose={()=>setMapOpen(false)} onChapter={goFromMap} onPremium={showPremium}/>}
      <Pebble {...{page,remaining,access,refresh}} mode={pebbleMode} setMode={openPebble} onManageMembership={()=>showPremium("membership")}/>
      {!reduced && !pebbleMode && (
        <>
          <Particles page={page} />
        </>
      )}
    </div>
  );
}
createRoot(document.querySelector("#root")).render(<TrialGate>{props=><App {...props}/>}</TrialGate>);

