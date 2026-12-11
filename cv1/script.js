/* =========================================================
   MD ABU SHAYED — PREMIUM 3D CV
   Theme, motion, Three.js scene, portrait fallback, print
   ========================================================= */
(function () {
  "use strict";

  var root = document.documentElement;
  var THEME_KEY = "mas-theme";
  var PLACEHOLDER_SRC = "../hislogo.svg";

  /* -------------------------------------------------------
     Helpers
     ------------------------------------------------------- */
  function prefersReducedMotion() {
    return (
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function safeStorageGet(key) {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function safeStorageSet(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      /* noop */
    }
  }

  function onReady(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else {
      fn();
    }
  }

  /* -------------------------------------------------------
     Theme
     ------------------------------------------------------- */
  var themeToggle = document.getElementById("themeToggle");
  var themeMeta = document.getElementById("themeColorMeta");

  function currentTheme() {
    var value = root.getAttribute("data-theme");
    return value === "light" ? "light" : "dark";
  }

  function applyTheme(theme, persist) {
    root.setAttribute("data-theme", theme);
    root.style.colorScheme = theme;

    if (themeToggle) {
      themeToggle.setAttribute(
        "aria-pressed",
        theme === "dark" ? "true" : "false",
      );
      themeToggle.setAttribute(
        "aria-label",
        theme === "dark" ? "Switch to light theme" : "Switch to dark theme",
      );
    }

    if (themeMeta) {
      themeMeta.setAttribute(
        "content",
        theme === "dark" ? "#04100b" : "#f3f4ef",
      );
    }

    if (persist) safeStorageSet(THEME_KEY, theme);

    if (window.__masScene && typeof window.__masScene.setTheme === "function") {
      window.__masScene.setTheme();
    }
  }

  function initTheme() {
    var stored = safeStorageGet(THEME_KEY);
    var theme =
      stored === "light" || stored === "dark"
        ? stored
        : window.matchMedia &&
            window.matchMedia("(prefers-color-scheme: light)").matches
          ? "light"
          : "dark";

    applyTheme(theme, false);

    if (themeToggle) {
      themeToggle.addEventListener("click", function () {
        var next = currentTheme() === "dark" ? "light" : "dark";

        root.classList.add("theme-transition");
        applyTheme(next, true);

        window.setTimeout(function () {
          root.classList.remove("theme-transition");
        }, 420);
      });
    }

    if (window.matchMedia) {
      var media = window.matchMedia("(prefers-color-scheme: light)");
      var onChange = function (event) {
        if (!safeStorageGet(THEME_KEY)) {
          applyTheme(event.matches ? "light" : "dark", false);
        }
      };

      if (typeof media.addEventListener === "function") {
        media.addEventListener("change", onChange);
      } else if (typeof media.addListener === "function") {
        media.addListener(onChange);
      }
    }
  }

  /* -------------------------------------------------------
     Portrait fallback
     ------------------------------------------------------- */
  function initPortrait() {
    var portrait = document.getElementById("portrait");
    var photo = document.getElementById("profilePhoto");

    if (!portrait || !photo) return;

    function showPlaceholder() {
      portrait.classList.remove("has-photo");
      portrait.classList.add("is-placeholder");
    }

    function showPhoto() {
      portrait.classList.remove("is-placeholder");
      portrait.classList.add("has-photo");
    }

    var src = photo.getAttribute("src") || "";

    if (!src || src.indexOf(PLACEHOLDER_SRC) !== -1) {
      showPlaceholder();
      return;
    }

    photo.addEventListener("load", function () {
      if (photo.naturalWidth > 0) showPhoto();
      else showPlaceholder();
    });

    photo.addEventListener("error", showPlaceholder);

    if (photo.complete) {
      if (photo.naturalWidth > 0) showPhoto();
      else showPlaceholder();
    }
  }

  /* -------------------------------------------------------
     Subtle pointer tilt (fine pointers only)
     ------------------------------------------------------- */
  function initTilt() {
    if (prefersReducedMotion()) return;
    if (!window.matchMedia || !window.matchMedia("(pointer: fine)").matches)
      return;

    var elements = document.querySelectorAll("[data-tilt]");
    if (!elements.length) return;

    Array.prototype.forEach.call(elements, function (element) {
      var strength = parseFloat(element.getAttribute("data-tilt")) || 5;

      element.addEventListener(
        "pointermove",
        function (event) {
          var rect = element.getBoundingClientRect();
          if (!rect.width || !rect.height) return;

          var px = (event.clientX - rect.left) / rect.width - 0.5;
          var py = (event.clientY - rect.top) / rect.height - 0.5;

          element.style.setProperty("--ry", (px * strength).toFixed(2) + "deg");
          element.style.setProperty(
            "--rx",
            (-py * strength).toFixed(2) + "deg",
          );
        },
        { passive: true },
      );

      element.addEventListener("pointerleave", function () {
        element.style.setProperty("--rx", "0deg");
        element.style.setProperty("--ry", "0deg");
      });
    });
  }

  /* -------------------------------------------------------
     GSAP / ScrollTrigger — progressive enhancement only
     Content remains visible if these libraries fail.
     ------------------------------------------------------- */
  function initMotion() {
    if (prefersReducedMotion()) return;
    if (!window.gsap || !window.ScrollTrigger) return;

    try {
      window.gsap.registerPlugin(window.ScrollTrigger);

      window.gsap.utils.toArray(".reveal").forEach(function (element) {
        window.gsap.from(element, {
          y: 26,
          autoAlpha: 0,
          duration: 0.75,
          ease: "power2.out",
          scrollTrigger: {
            trigger: element,
            start: "top 90%",
            once: true,
          },
          onComplete: function () {
            window.gsap.set(element, { clearProps: "all" });
          },
        });
      });
    } catch (error) {
      if (window.gsap) {
        try {
          window.gsap.set(".reveal", { clearProps: "all" });
        } catch (e) {
          /* noop */
        }
      }
    }
  }

  /* -------------------------------------------------------
     Three.js — restrained background scene
     ------------------------------------------------------- */
  function initScene() {
    if (!window.THREE) return;
    if (prefersReducedMotion()) return;

    var container = document.getElementById("scene-root");
    if (!container) return;

    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
      });
    } catch (error) {
      container.hidden = true;
      return;
    }

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
    camera.position.z = 7;

    var group = new THREE.Group();
    scene.add(group);

    var accentMaterial;
    var blueMaterial;
    var pointMaterial;

    try {
      accentMaterial = new THREE.MeshBasicMaterial({
        color: 0x66d7b0,
        wireframe: true,
        transparent: true,
        opacity: 0.12,
      });

      blueMaterial = new THREE.MeshBasicMaterial({
        color: 0x86a9ff,
        transparent: true,
        opacity: 0.16,
      });

      pointMaterial = new THREE.PointsMaterial({
        color: 0x66d7b0,
        size: 0.022,
        transparent: true,
        opacity: 0.5,
        sizeAttenuation: true,
      });

      var ico = new THREE.Mesh(
        new THREE.IcosahedronGeometry(2.4, 1),
        accentMaterial,
      );
      group.add(ico);

      var ring = new THREE.Mesh(
        new THREE.TorusGeometry(3.1, 0.006, 8, 120),
        blueMaterial,
      );
      ring.rotation.x = Math.PI / 2.4;
      ring.rotation.y = 0.35;
      group.add(ring);
    } catch (error) {
      /* Geometry can fail on very old WebGL implementations. */
    }

    var points = null;

    try {
      var isSmall = window.innerWidth < 768;
      var count = isSmall ? 220 : 430;
      var positions = new Float32Array(count * 3);

      for (var i = 0; i < count; i += 1) {
        var radius = 3.4 + Math.random() * 3.8;
        var theta = Math.random() * Math.PI * 2;
        var phi = Math.acos(2 * Math.random() - 1);

        positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
        positions[i * 3 + 2] = radius * Math.cos(phi);
      }

      var geometry = new THREE.BufferGeometry();
      geometry.setAttribute(
        "position",
        new THREE.BufferAttribute(positions, 3),
      );
      points = new THREE.Points(geometry, pointMaterial);
      scene.add(points);
    } catch (error) {
      /* Particle field is optional. */
    }

    container.appendChild(renderer.domElement);

    var targetX = 0;
    var targetY = 0;
    var pointerEnabled =
      window.matchMedia && window.matchMedia("(pointer: fine)").matches;

    function onPointerMove(event) {
      targetX = (event.clientX / window.innerWidth - 0.5) * 0.7;
      targetY = (event.clientY / window.innerHeight - 0.5) * 0.5;
    }

    if (pointerEnabled && !prefersReducedMotion()) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
    }

    function resize() {
      var width = container.clientWidth || window.innerWidth;
      var height = container.clientHeight || window.innerHeight;

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }

    resize();

    var resizeTimer = null;
    window.addEventListener(
      "resize",
      function () {
        if (resizeTimer) window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(resize, 160);
      },
      { passive: true },
    );

    var running = true;
    var rafId = null;

    function animate(time) {
      if (!running) {
        rafId = null;
        return;
      }

      var t = typeof time === "number" ? time : 0;

      group.rotation.y += 0.0009;
      group.rotation.x = Math.sin(t * 0.00016) * 0.1;

      if (points) {
        points.rotation.y -= 0.00035;
        points.rotation.x = Math.cos(t * 0.00012) * 0.06;
      }

      camera.position.x += (targetX - camera.position.x) * 0.035;
      camera.position.y += (-targetY - camera.position.y) * 0.035;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(animate);
    }

    function start() {
      if (rafId !== null) return;
      running = true;
      rafId = window.requestAnimationFrame(animate);
    }

    function stop() {
      running = false;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop();
      else start();
    });

    function setTheme() {
      if (!window.THREE) return;

      var styles = window.getComputedStyle(root);
      var accent = styles.getPropertyValue("--accent").trim();
      var blue = styles.getPropertyValue("--blue").trim();

      try {
        if (accentMaterial && accent) accentMaterial.color.set(accent);
        if (blueMaterial && blue) blueMaterial.color.set(blue);
        if (pointMaterial && accent) pointMaterial.color.set(accent);
      } catch (error) {
        /* noop */
      }
    }

    window.__masScene = { setTheme: setTheme };

    start();
  }

  function scheduleScene() {
    if (prefersReducedMotion()) return;

    function boot() {
      if (!window.THREE) return;
      try {
        initScene();
      } catch (error) {
        /* scene is optional */
      }
    }

    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(boot, { timeout: 1400 });
    } else {
      window.setTimeout(boot, 500);
    }
  }

  /* -------------------------------------------------------
     Print
     ------------------------------------------------------- */
  function initPrint() {
    var printBtn = document.getElementById("printBtn");
    if (!printBtn) return;

    printBtn.addEventListener("click", function () {
      window.print();
    });
  }

  /* -------------------------------------------------------
     Boot
     ------------------------------------------------------- */
  onReady(function () {
    initTheme();
    initPortrait();
    initTilt();
    initMotion();
    initPrint();
    scheduleScene();
  });
})();
