// js/labs/magnitude-lab.js
window.initMagnitudeLab = function (containerId, toggleBtnId, statusTextId) {
  console.log("Initializing 3D Magnitude Comparison Lab...");

  const container = document.getElementById(containerId);
  const toggleBtn = document.getElementById(toggleBtnId);
  const statusText = document.getElementById(statusTextId);
  if (!container) return;

  container.innerHTML = "";

  const width = container.clientWidth || 800;
  const height = container.clientHeight || 400;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000011); // Matches solar-system.js

  const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 2000);
  camera.position.set(0, 14, 26);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(window.devicePixelRatio);
  container.appendChild(renderer.domElement);

  // Camera controls (same pattern as solar-system.js)
  let controls;
  if (typeof THREE.OrbitControls !== "undefined") {
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 5;
    controls.maxDistance = 120;
  }

  // Lighting
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
  scene.add(ambientLight);
  const centerLight = new THREE.PointLight(0xffffff, 1.5, 200);
  scene.add(centerLight);

  // Background Starfield (adapted from solar-system.js)
  function createBackgroundStars() {
    const starCount = 4000;
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);

    for (let i = 0; i < starCount; i++) {
      const r = 400 + Math.random() * 50;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);

      const brightness = 0.7 + Math.random() * 0.3;
      colors[i * 3] = brightness;
      colors[i * 3 + 1] = brightness;
      colors[i * 3 + 2] = 1.0;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.8,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
    });
    scene.add(new THREE.Points(geo, mat));
  }
  createBackgroundStars();

  // Observer (Earth / Sun reference point at center)
  const observerGeo = new THREE.SphereGeometry(0.6, 24, 24);
  const observerMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const observer = new THREE.Mesh(observerGeo, observerMat);
  scene.add(observer);

  // 10-Parsec Standard Ring (radius = 10 units)
  const ringGeo = new THREE.RingGeometry(9.9, 10.1, 64);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.5,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = Math.PI / 2;
  scene.add(ring);

  // Real Star Catalog Data: Apparent (m), Absolute (M), Distance in parsecs (d)
  const starsData = [
    { name: "Sirius", m: -1.46, M: 1.42, d: 2.64, angle: 0.4, color: 0xa5f3fc },
    { name: "Proxima Centauri", m: 11.13, M: 15.60, d: 1.30, angle: 2.1, color: 0xf87171 },
    { name: "Betelgeuse", m: 0.42, M: -5.85, d: 168.0, angle: 3.8, color: 0xfb923c },
    { name: "Rigel", m: 0.13, M: -7.84, d: 260.0, angle: 5.2, color: 0x60a5fa },
  ];

  const starMeshes = starsData.map((star) => {
    const apparentDist = Math.log10(star.d + 1) * 10;
    const geo = new THREE.SphereGeometry(1, 32, 32);
    const mat = new THREE.MeshBasicMaterial({ color: star.color });
    const mesh = new THREE.Mesh(geo, mat);

    mesh.position.set(
      Math.cos(star.angle) * apparentDist,
      0,
      Math.sin(star.angle) * apparentDist
    );

    const appScale = Math.max(0.25, (6 - star.m) * 0.25);
    mesh.scale.setScalar(appScale);
    mesh.userData = star;

    scene.add(mesh);
    return { ...star, mesh, apparentDist, currentDist: apparentDist, currentScale: appScale };
  });

  // Click any star to inspect its Distance Modulus math (adapted from solar-system.js)
  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  renderer.domElement.addEventListener("click", (event) => {
    const rect = renderer.domElement.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);
    const hits = raycaster.intersectObjects(starMeshes.map((s) => s.mesh));
    if (hits.length > 0 && statusText) {
      const s = hits[0].object.userData;
      const modulus = (s.m - s.M).toFixed(2);
      statusText.innerHTML = `<strong>Selected Star: ${s.name}</strong> | Distance (d) = <b>${s.d} pc</b> | Apparent (m) = <b>${s.m}</b> | Absolute (M) = <b>${s.M}</b> | Distance Modulus (m - M) = <b>${modulus}</b>`;
    }
  });

  let isAbsoluteMode = false;
  if (toggleBtn) {
    toggleBtn.onclick = () => {
      isAbsoluteMode = !isAbsoluteMode;
      toggleBtn.textContent = isAbsoluteMode
        ? "Mode: ABSOLUTE Magnitude (All at 10 pc) — Click for Apparent"
        : "Mode: APPARENT Magnitude (True Distance) — Click for 10 pc";
      if (statusText) {
        statusText.innerHTML = isAbsoluteMode
          ? "<strong>10-Parsec Ring Active:</strong> All stars moved to <b>10 pc</b>! Notice how <b>Rigel (M = -7.84)</b> and <b>Betelgeuse (M = -5.85)</b> now dwarf <b>Sirius (M = +1.42)</b>."
          : "<strong>Earth View:</strong> <b>Sirius (m = -1.46)</b> looks brightest because it is only 2.64 pc away. Click any star to inspect its formula!";
      }
    };
  }

  window.addEventListener("resize", () => {
    if (!container.clientWidth) return;
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
  });

  function animate() {
    requestAnimationFrame(animate);

    starMeshes.forEach((s) => {
      const goalDist = isAbsoluteMode ? 10.0 : s.apparentDist;
      const goalScale = isAbsoluteMode
        ? Math.max(0.2, (8 - s.M) * 0.22)
        : Math.max(0.25, (6 - s.m) * 0.25);

      s.currentDist += (goalDist - s.currentDist) * 0.08;
      s.currentScale += (goalScale - s.currentScale) * 0.08;

      s.mesh.position.x = Math.cos(s.angle) * s.currentDist;
      s.mesh.position.z = Math.sin(s.angle) * s.currentDist;
      s.mesh.scale.setScalar(s.currentScale);
    });

    if (controls) controls.update();
    renderer.render(scene, camera);
  }
  animate();

  window.magnitudeLabScene = scene;
};
