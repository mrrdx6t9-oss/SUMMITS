import {
  Scene,
  PerspectiveCamera,
  WebGLRenderer,
  BufferGeometry,
  Float32BufferAttribute,
  ShaderMaterial,
  Points,
  Color,
} from "three";
export function field(canvas, page) {
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    powerPreference: "low-power",
  });
  const scene = new Scene(),
    camera = new PerspectiveCamera(54, 1, 0.1, 50);
  camera.position.z = 10;
  const resize = () => {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  };
  resize();
  const count = innerWidth < 700 ? 540 : 1400;
  const pos = Float32Array.from(
    { length: count * 3 },
    (_, i) => Math.random() * [36, 22, 16][i % 3] - [18, 11, 8][i % 3],
  );
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(pos, 3));
  const uniforms = {
    t: { value: 0 },
    storm: { value: 0 },
    dir: { value: page === 0 ? -1 : 1 },
    color: {
      value: new Color(["#effaff", "#ff9b57", "#64ffe0", "#cbd2ff"][page]),
    },
  };
  const mat = new ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `uniform float t,storm,dir;varying float a;
 void main(){vec3 p=position;
 p.x=mod(p.x+.17*t+sin(p.y+t*.41)*.36+18.,36.)-18.;
 p.y=mod(p.y+t*dir*.24+11.,22.)-11.;
 vec4 v=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*v;
 gl_PointSize=clamp(22./-v.z,1.2,5.)+storm*2.;
 a=(.52+.28*sin(t+p.z*22.))*(step(0.,p.z)+storm);}`,
    fragmentShader: `uniform vec3 color;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(color,a*(1.-smoothstep(.04,.5,d)));}`,
  });
  const points = new Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);
  let time = 0,
    frame,
    until = 0,
    last = 0;
  const root = canvas.closest(".page");
  const tint = () => {
    if (page === 0)
      uniforms.color.value.set(
        getComputedStyle(root).getPropertyValue("--tone").trim(),
      );
  };
  const observer = new MutationObserver(tint);
  observer.observe(root, {
    attributes: true,
    attributeFilter: ["data-season"],
  });
  tint();
  const storm = () => (until = performance.now() + 3600);
  const draw = (now) => {
    frame = requestAnimationFrame(draw);
    if (page === 0 && scrollY > innerHeight) {
      canvas.hidden = true;
      return;
    }
    canvas.hidden = false;
    let amp = Math.min(1, Math.max(0, (until - now) / 2100));
    time += Math.min(52, now - last) * 0.001 * (1 + amp * 18);
    last = now;
    uniforms.t.value = time;
    uniforms.storm.value = amp;
    camera.position.y = (-scrollY * 0.0015) % 3;
    renderer.render(scene, camera);
  };
  frame = requestAnimationFrame(draw);
  window.addEventListener("resize", resize);
  window.addEventListener("storm", storm);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", resize);
    window.removeEventListener("storm", storm);
    observer.disconnect();
    geo.dispose();
    mat.dispose();
    renderer.dispose();
  };
}
