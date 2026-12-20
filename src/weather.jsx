import React, { useRef, useEffect, useLayoutEffect } from "react";
let audio, volume, filter;
export function wind(on, gust = false) {
  if (!window.AudioContext) return;
  if (!audio) {
    audio = new AudioContext();
    const n = audio.sampleRate * 6,
      buffer = audio.createBuffer(1, n, audio.sampleRate),
      samples = buffer.getChannelData(0);
    for (let i = 0; i < n; i++) samples[i] = Math.random() * 2 - 1;
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    filter = audio.createBiquadFilter();
    filter.frequency.value = 380;
    const lfo = audio.createOscillator(),
      amp = audio.createGain();
    amp.gain.value = 105;
    lfo.frequency.value = 0.126;
    lfo.connect(amp).connect(filter.frequency);
    lfo.start();
    volume = audio.createGain();
    volume.gain.value = 0;
    source.connect(filter).connect(volume).connect(audio.destination);
    source.start();
  }
  audio.resume();
  const t = audio.currentTime,
    g = volume.gain,
    f = filter.frequency;
  g.cancelScheduledValues(t);
  f.cancelScheduledValues(t);
  g.setTargetAtTime(gust ? 0.61 : on ? 0.26 : 0, t, 0.23);
  f.setTargetAtTime(gust ? 1350 : 385, t, 0.48);
  if (gust) {
    g.setTargetAtTime(on ? 0.26 : 0, t + 1.4, 0.68);
    f.setTargetAtTime(385, t + 1, 0.8);
  }
}
export function useEffects(page, reduced) {
  const scroller = useRef();
  useLayoutEffect(() => {
    if (reduced) return;
    let dead = false,
      detach;
    const start = () =>
      import("./motion.js").then(({ attach }) => {
        if (!dead) detach = attach(scroller);
      });
    const id = setTimeout(start, page ? 0 : 460);
    return () => {
      dead = true;
      clearTimeout(id);
      detach?.();
    };
  }, [page, reduced]);
  return (target) =>
    scroller.current
      ? scroller.current.scrollTo(target)
      : target === 0
        ? window.scrollTo(0, 0)
        : target.scrollIntoView();
}
export function Loader() {
  const el = useRef();
  useEffect(() => {
    const node = el.current,
      t = performance.now();
    let id;
    const count = (now) => {
      let a = Math.min(1, (now - t) / 660);
      node.firstChild.textContent =
        Math.round(8849 * a).toLocaleString("en-US") + " m";
      if (a < 1) id = requestAnimationFrame(count);
      else node.classList.add("done");
    };
    id = requestAnimationFrame(count);
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <div className="loader" ref={el} aria-hidden="true">
      <span>0 m</span>
      <small>SUMMITS</small>
    </div>
  );
}
export function Particles({ page }) {
  const canvas = useRef(),
    cursor = useRef();
  useEffect(() => {
    let dead = false,
      dispose = () => {},
      last = 0;
    const c = cursor.current,
      desktop = matchMedia("(pointer:fine)").matches;
    function puff(x, y, burst = false) {
      const daddy = document.querySelector("dialog[open]") || document.body;
      for (let i = 0; i < (burst ? [18, 3, 15, 16][page] : 1); i++) {
        const a = Math.random() * 6.28,
          r = burst ? 28 + Math.random() * 67 : 14;
        const el = document.createElement("i");
        el.className = "dust d" + page + (burst ? " pop" : "");
        el.style.left = x + "px";
        el.style.top = y + "px";
        daddy.append(el);
        const dx = Math.sin(a) * r,
          dy = Math.cos(a) * r;
        const anim = el.animate(
          [
            { opacity: 0.97, transform: "rotate(" + a + "rad)" },
            {
              opacity: 0,
              transform:
                page === 1
                  ? "scale(" + (burst ? 8 + i * 5 : 3) + ")"
                  : "translate(" +
                    dx +
                    "px," +
                    (dy + (page === 0 ? 16 : 0)) +
                    "px) rotate(" +
                    a +
                    "rad) scale(.35)",
            },
          ],
          { duration: burst ? 790 : 550, easing: "ease-out" },
        );
        anim.onfinish = () => el.remove();
      }
    }
    function move(e) {
      if (!desktop || e.pointerType === "touch") return;
      c.style.transform =
        "translate3d(" + e.clientX + "px," + e.clientY + "px,0)";
      c.style.opacity = 1;
      if (page !== 3 && performance.now() - last > (page === 1 ? 115 : 52)) {
        last = performance.now();
        puff(e.clientX, e.clientY);
      }
    }
    const click = (e) => puff(e.clientX, e.clientY, true);
    const hide = () => (c.style.opacity = 0);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerdown", click);
    document.addEventListener("pointerleave", hide);
    const node = canvas.current;
    let pending = false,
      loaded = false;
    const remember = () => {
      if (!loaded) pending = true;
    };
    window.addEventListener("storm", remember);
    const timer = setTimeout(async () => {
      try {
        const { field } = await import("./field.js");
        if (!dead) {
          dispose = field(node, page);
          loaded = true;
          if (pending) window.dispatchEvent(new Event("storm"));
        }
      } catch {
        if (!dead) node.classList.add("static");
      }
    }, 1200);
    return () => {
      dead = true;
      window.removeEventListener("storm", remember);
      clearTimeout(timer);
      dispose();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", click);
      document.removeEventListener("pointerleave", hide);
    };
  }, [page]);
  return (
    <>
      <canvas
        key={page}
        aria-hidden="true"
        className="particles"
        ref={canvas}
      />
      <div aria-hidden="true" className="pointer" ref={cursor}>
        <i />
      </div>
    </>
  );
}
