import Lenis from "lenis";
import "lenis/dist/lenis.css";
export function attach(scroller) {
  const lenis = new Lenis({
    duration: 1.04,
    autoRaf: true,
    prevent: (n) => n.tagName === "DIALOG",
  });
  scroller.current = lenis;
  return () => {
    lenis.destroy();
    scroller.current = null;
  };
}
