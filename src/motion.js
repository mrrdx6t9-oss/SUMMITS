import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
gsap.registerPlugin(ScrollTrigger);

export function animateStory() {
  const ctx = gsap.context(() => {
    gsap.utils.toArray(".reveal").forEach((n) =>
      gsap.from(n, {
        y: 36,
        opacity: 0.18,
        duration: 0.7,
        ease: "power2.out",
        scrollTrigger: { trigger: n, start: "top 96%", once: true },
      }),
    );
    gsap.utils.toArray(".cover img").forEach((n) =>
      gsap.to(n, {
        yPercent: 15,
        ease: "none",
        scrollTrigger: {
          trigger: n.parentNode,
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      }),
    );
  });
  ScrollTrigger.refresh();
  return () => ctx.revert();
}
