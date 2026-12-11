import * as THREE from "three";

const root = document.documentElement;
const toggle = document.getElementById("themeToggle");
const sceneHost = document.getElementById("threeScene");

const savedTheme = localStorage.getItem("abdullah-cv-theme");
if (savedTheme === "dark") root.dataset.theme = "dark";

function setTheme() {
  const dark = root.dataset.theme === "dark";
  toggle?.setAttribute("aria-pressed", String(dark));
  if (toggle)
    toggle.querySelector(".theme-icon").textContent = dark ? "☀" : "◐";
}

setTheme();

toggle?.addEventListener("click", () => {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = next === "dark" ? "dark" : "light";
  localStorage.setItem("abdullah-cv-theme", next);
  setTheme();
});

const reduceMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;
const finePointer = window.matchMedia("(pointer:fine)").matches;

if (!reduceMotion && sceneHost) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    55,
    innerWidth / innerHeight,
    0.1,
    100,
  );

  camera.position.set(0, 0, 14);

  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: false,
    powerPreference: "high-performance",
  });

  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
  renderer.setSize(innerWidth, innerHeight);
  sceneHost.appendChild(renderer.domElement);

  const group = new THREE.Group();
  scene.add(group);

  const palette = [0x063b2a, 0x0b3d91, 0xd90429, 0xffd500];

  const geometries = [
    new THREE.IcosahedronGeometry(0.72, 0),
    new THREE.TorusGeometry(0.55, 0.16, 8, 18),
    new THREE.BoxGeometry(0.9, 0.9, 0.9),
  ];

  for (let i = 0; i < 14; i++) {
    const mesh = new THREE.Mesh(
      geometries[i % geometries.length],
      new THREE.MeshBasicMaterial({
        color: palette[i % palette.length],
        wireframe: true,
        transparent: true,
        opacity: 0.12,
      }),
    );

    mesh.position.set(
      (Math.random() - 0.5) * 17,
      (Math.random() - 0.5) * 13,
      (Math.random() - 0.5) * 7,
    );

    mesh.rotation.set(
      Math.random() * Math.PI,
      Math.random() * Math.PI,
      Math.random() * Math.PI,
    );

    mesh.userData.spin = 0.0015 + Math.random() * 0.003;
    mesh.userData.phase = Math.random() * Math.PI * 2;

    group.add(mesh);
  }

  const points = [];

  for (let i = 0; i < 95; i++) {
    points.push(
      (Math.random() - 0.5) * 18,
      (Math.random() - 0.5) * 13,
      (Math.random() - 0.5) * 8,
    );
  }

  const pGeo = new THREE.BufferGeometry();

  pGeo.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));

  const pMat = new THREE.PointsMaterial({
    color: 0x063b2a,
    size: 0.035,
    transparent: true,
    opacity: 0.4,
    sizeAttenuation: true,
  });

  scene.add(new THREE.Points(pGeo, pMat));

  let targetX = 0;
  let targetY = 0;

  addEventListener(
    "pointermove",
    (e) => {
      targetX = (e.clientX / innerWidth - 0.5) * 0.75;
      targetY = (e.clientY / innerHeight - 0.5) * 0.55;
    },
    { passive: true },
  );

  let raf = 0;

  const animate = (t) => {
    raf = requestAnimationFrame(animate);

    group.rotation.y += (targetX - group.rotation.y) * 0.008;
    group.rotation.x += (targetY - group.rotation.x) * 0.008;

    group.children.forEach((m) => {
      m.rotation.x += m.userData.spin;
      m.rotation.y += m.userData.spin * 1.4;

      m.position.y += Math.sin(t * 0.00035 + m.userData.phase) * 0.00045;
    });

    renderer.render(scene, camera);
  };

  animate(0);

  const onResize = () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();

    renderer.setSize(innerWidth, innerHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
  };

  addEventListener("resize", onResize);

  if (!finePointer) {
    document
      .querySelectorAll("[data-tilt]")
      .forEach((el) => (el.style.transform = "none"));
  }
}

if (!reduceMotion && finePointer) {
  document.querySelectorAll("[data-tilt]").forEach((card) => {
    let raf = 0;

    const reset = () => {
      cancelAnimationFrame(raf);

      raf = requestAnimationFrame(() => {
        card.style.transform =
          "perspective(1100px) rotateX(0deg) rotateY(0deg) translateZ(0)";
      });
    };

    card.addEventListener(
      "pointermove",
      (e) => {
        const r = card.getBoundingClientRect();

        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;

        const ry = (px - 0.5) * 3.6;
        const rx = -(py - 0.5) * 3.2;

        cancelAnimationFrame(raf);

        raf = requestAnimationFrame(() => {
          card.style.transform =
            `perspective(1100px) rotateX(${rx}deg) ` +
            `rotateY(${ry}deg) translateZ(2px)`;
        });
      },
      { passive: true },
    );

    card.addEventListener("pointerleave", reset, { passive: true });
  });
}

const sectionObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
      }
    });
  },
  {
    threshold: 0.08,
  },
);

document
  .querySelectorAll(".section, .project-card")
  .forEach((el) => sectionObserver.observe(el));

window.addEventListener("beforeprint", () =>
  document.body.classList.add("printing"),
);

window.addEventListener("afterprint", () =>
  document.body.classList.remove("printing"),
);
