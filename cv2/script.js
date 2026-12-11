/*
  Premium 3D Animated Professional CV
  Progressive enhancement: all CV content remains available if a CDN or WebGL fails.
*/
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var isPdfMode = new URLSearchParams(window.location.search).has('pdf');

  if (reduceMotion.matches) doc.body && doc.body.classList.add('reduced-motion');
  reduceMotion.addEventListener('change', function (event) {
    if (doc.body) doc.body.classList.toggle('reduced-motion', event.matches);
  });

  function ready(callback) {
    if (doc.readyState !== 'loading') callback();
    else doc.addEventListener('DOMContentLoaded', callback, { once: true });
  }

  ready(function () {
    initialiseTheme();
    initialisePhotoFallback();
    initialisePrintControl();
    initialiseRevealAnimations();

    if (!isPdfMode && !reduceMotion.matches) {
      schedule(function () {
        loadScript('https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js')
          .then(function () {
            return loadScript('https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/ScrollTrigger.min.js');
          })
          .then(initialiseGsapEnhancements)
          .catch(function () {
            // CSS reveal animations remain active; no user-facing failure.
          });
      });

      schedule(function () {
        loadScript('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js')
          .then(initialiseThreeScene)
          .catch(function () {
            var canvas = doc.getElementById('ambient-canvas');
            if (canvas) canvas.style.display = 'none';
          });
      });
    } else if (doc.getElementById('ambient-canvas')) {
      doc.getElementById('ambient-canvas').style.display = 'none';
    }
  });

  function schedule(callback) {
    if ('requestIdleCallback' in window) window.requestIdleCallback(callback, { timeout: 1400 });
    else window.setTimeout(callback, 180);
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var script = doc.createElement('script');
      script.src = src;
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.onload = resolve;
      script.onerror = reject;
      doc.head.appendChild(script);
    });
  }

  function initialiseTheme() {
    var toggle = doc.getElementById('themeToggle');
    if (!toggle) return;

    var systemTheme = window.matchMedia('(prefers-color-scheme: light)');
    var storedTheme = null;
    try { storedTheme = localStorage.getItem('cv-theme'); } catch (error) { /* storage unavailable */ }

    if (!storedTheme) storedTheme = systemTheme.matches ? 'light' : 'dark';
    applyTheme(storedTheme);

    systemTheme.addEventListener('change', function (event) {
      var current = null;
      try { current = localStorage.getItem('cv-theme'); } catch (error) { /* ignore */ }
      if (!current) applyTheme(event.matches ? 'light' : 'dark');
    });

    toggle.addEventListener('click', function () {
      var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try { localStorage.setItem('cv-theme', next); } catch (error) { /* private mode */ }
    });

    function applyTheme(theme) {
      root.dataset.theme = theme;
      var isLight = theme === 'light';
      toggle.setAttribute('aria-pressed', String(isLight));
      toggle.setAttribute('aria-label', isLight ? 'Switch to dark theme' : 'Switch to light theme');
      var metaTheme = doc.querySelector('meta[name="theme-color"]');
      if (metaTheme) metaTheme.setAttribute('content', isLight ? '#f4f7f6' : '#07110e');
    }
  }

  function initialisePhotoFallback() {
    var image = doc.getElementById('profilePhoto');
    if (!image) return;

    var placeholder = doc.getElementById('photoPlaceholder');
    var fallback = function () {
      image.classList.add('is-invalid');
      image.setAttribute('aria-hidden', 'true');
      if (placeholder) {
        placeholder.setAttribute('aria-hidden', 'false');
        placeholder.style.zIndex = '3';
      }
    };

    if (!image.getAttribute('src') || image.getAttribute('src') === 'PASTE_YOUR_IMAGE_URL_HERE') {
      fallback();
      return;
    }

    image.addEventListener('error', fallback, { once: true });
    if (image.complete && image.naturalWidth === 0) fallback();
  }

  function initialisePrintControl() {
    var button = doc.getElementById('printButton');
    if (!button) return;
    button.addEventListener('click', function () {
      window.print();
    });

    window.addEventListener('beforeprint', function () {
      doc.querySelectorAll('.reveal').forEach(function (element) {
        element.classList.add('is-visible');
      });
    });
  }

  function initialiseRevealAnimations() {
    var elements = Array.prototype.slice.call(doc.querySelectorAll('.reveal'));
    if (!elements.length) return;

    if (reduceMotion.matches || !('IntersectionObserver' in window)) {
      elements.forEach(function (element) { element.classList.add('is-visible'); });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, {
      root: null,
      rootMargin: '0px 0px -8% 0px',
      threshold: 0.08
    });

    elements.forEach(function (element, index) {
      element.style.transitionDelay = Math.min(index % 3, 2) * 70 + 'ms';
      observer.observe(element);
    });
  }

  function initialiseGsapEnhancements() {
    if (!window.gsap || reduceMotion.matches) return;
    var gsap = window.gsap;

    if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);

    gsap.from('.hero-content > *, .portrait-stage', {
      autoAlpha: 0,
      y: 26,
      duration: 0.85,
      stagger: 0.075,
      ease: 'power3.out',
      clearProps: 'transform,opacity,visibility'
    });

    gsap.to('.hero-kicker span', {
      scale: 1.25,
      repeat: -1,
      yoyo: true,
      duration: 1.4,
      ease: 'sine.inOut'
    });

    if (window.ScrollTrigger) {
      gsap.utils.toArray('.section-heading').forEach(function (heading) {
        gsap.from(heading, {
          autoAlpha: 0,
          x: -18,
          duration: 0.65,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: heading,
            start: 'top 86%',
            once: true
          },
          clearProps: 'all'
        });
      });
    }

    doc.addEventListener('visibilitychange', function () {
      if (document.hidden) gsap.globalTimeline.pause();
      else gsap.globalTimeline.resume();
    });
  }

  function initialiseThreeScene() {
    if (!window.THREE || reduceMotion.matches || isPdfMode) return;

    var canvas = doc.getElementById('ambient-canvas');
    if (!canvas) return;

    var probe = doc.createElement('canvas');
    var gl = probe.getContext('webgl') || probe.getContext('experimental-webgl');
    if (!gl) {
      canvas.style.display = 'none';
      return;
    }

    var THREE = window.THREE;
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'low-power'
      });
    } catch (error) {
      canvas.style.display = 'none';
      return;
    }

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(52, 1, 0.1, 100);
    camera.position.set(0, 0, 8);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.setClearColor(0x000000, 0);

    var group = new THREE.Group();
    scene.add(group);

    var particleCount = 92;
    var positions = new Float32Array(particleCount * 3);
    for (var i = 0; i < particleCount; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 16;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 10;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 8;
    }
    var particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    var particles = new THREE.Points(particleGeometry, new THREE.PointsMaterial({
      color: 0xffd500,
      size: 0.035,
      transparent: true,
      opacity: 0.55,
      depthWrite: false
    }));
    group.add(particles);

    var knot = new THREE.Mesh(
      new THREE.TorusKnotGeometry(2.3, 0.018, 96, 8, 2, 5),
      new THREE.MeshBasicMaterial({ color: 0x4f7cff, wireframe: true, transparent: true, opacity: 0.16 })
    );
    knot.position.set(4.2, 1.6, -2.2);
    knot.rotation.set(0.7, 0.25, 0.1);
    group.add(knot);

    var forestShape = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.45, 1),
      new THREE.MeshBasicMaterial({ color: 0x1b5a46, wireframe: true, transparent: true, opacity: 0.18 })
    );
    forestShape.position.set(-4.8, -2.6, -2.8);
    group.add(forestShape);

    var mouse = { x: 0, y: 0 };
    var pointerAllowed = window.matchMedia('(pointer: fine)').matches;
    if (pointerAllowed) {
      window.addEventListener('pointermove', function (event) {
        mouse.x = (event.clientX / window.innerWidth - 0.5) * 0.7;
        mouse.y = (event.clientY / window.innerHeight - 0.5) * 0.45;
      }, { passive: true });
    }

    var running = true;
    var inView = true;
    var frameId = null;

    function resize() {
      var width = window.innerWidth;
      var height = window.innerHeight;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }

    function render(time) {
      frameId = null;
      if (!running || !inView || document.hidden) return;

      var seconds = time * 0.001;
      group.rotation.y = seconds * 0.035 + mouse.x * 0.08;
      group.rotation.x = Math.sin(seconds * 0.14) * 0.035 + mouse.y * 0.04;
      knot.rotation.z = seconds * 0.08;
      forestShape.rotation.y = -seconds * 0.055;
      renderer.render(scene, camera);

      frameId = window.requestAnimationFrame(render);
    }

    function requestRender() {
      if (!frameId && running && inView && !document.hidden) frameId = window.requestAnimationFrame(render);
    }

    if ('IntersectionObserver' in window) {
      var visibilityObserver = new IntersectionObserver(function (entries) {
        inView = entries.some(function (entry) { return entry.isIntersecting; });
        if (inView) requestRender();
      }, { threshold: 0.01 });
      visibilityObserver.observe(canvas);
    }

    doc.addEventListener('visibilitychange', function () {
      if (!document.hidden) requestRender();
    });

    window.addEventListener('resize', function () {
      resize();
      requestRender();
    }, { passive: true });

    resize();
    requestRender();
  }
})();
