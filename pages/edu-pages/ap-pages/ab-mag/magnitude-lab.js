document.addEventListener("DOMContentLoaded", function () {
  const form = document.getElementById("mag-compare-form");
  const observerInput = document.getElementById("observer-input");
  const viewingInput = document.getElementById("viewing-input");
  const btnApparent = document.getElementById("btn-apparent");
  const btnAbsolute = document.getElementById("btn-absolute");
  const statusText = document.getElementById("lab-status-text");
  const container = document.getElementById("magnitude-canvas-container");

  if (!container || !form) return;

  const width = container.clientWidth || 800;
  const height = container.clientHeight || 420;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000011);

  const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 2000);
  camera.position.set(0, 16, 28);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(window.devicePixelRatio);
  container.appendChild(renderer.domElement);

  let controls;
  if (typeof THREE.OrbitControls !== "undefined") {
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
  }

  // Observer Marker at Center (0, 0, 0)
  const observerMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.6, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  scene.add(observerMesh);

  // 10-Parsec Reference Ring (radius = 10 units)
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(9.9, 10.1, 64),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
  );
  ring.rotation.x = Math.PI / 2;
  scene.add(ring);

  let activeStarMeshes = [];
  let isAbsoluteMode = false;

  function renderStarsIn3D(starsList) {
    activeStarMeshes.forEach((s) => scene.remove(s.mesh));
    activeStarMeshes = [];

    starsList.forEach((star) => {
      const len = Math.sqrt(star.dx * star.dx + star.dy * star.dy + star.dz * star.dz) || 1;
      const ux = star.dx / len;
      const uy = star.dy / len;
      const uz = star.dz / len;

      const visualAppDist = Math.log10(star.distance_pc + 1) * 10;

      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(1, 32, 32),
        new THREE.MeshBasicMaterial({ color: star.color || 0xffffff })
      );

      mesh.position.set(ux * visualAppDist, uy * visualAppDist, uz * visualAppDist);
      const appScale = Math.max(0.25, (6 - star.apparent_m) * 0.25);
      mesh.scale.setScalar(appScale);
      mesh.userData = star;
      scene.add(mesh);

      activeStarMeshes.push({
        ...star,
        mesh,
        ux, uy, uz,
        visualAppDist,
        currentDist: visualAppDist,
        currentScale: appScale,
      });
    });
  }

  let msg = `Loaded <b>${data.stars.length}</b> object(s) observed from <b>${data.observer}</b>.`;
  if (data.not_found && data.not_found.length > 0) {
    msg += ` <span style="color:#f87171;">(Not found / no parallax: ${data.not_found.join(", ")})</span>`;
  }
  statusText.innerHTML = msg;


  btnApparent.addEventListener("click", () => {
    isAbsoluteMode = false;
    statusText.innerHTML = "<strong>Apparent Mode:</strong> True 3D coordinates & brightness as seen from <b>" + (observerInput.value || "Observer") + "</b>.";
  });

  btnAbsolute.addEventListener("click", () => {
    isAbsoluteMode = true;
    statusText.innerHTML = "<strong>Absolute Mode (10 pc):</strong> All observed objects placed at <b>10 parsecs</b> from <b>" + (observerInput.value || "Observer") + "</b>.";
  });

  // Click any star in 3D to see its exact numbers
  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  renderer.domElement.addEventListener("click", (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    const hits = raycaster.intersectObjects(activeStarMeshes.map((s) => s.mesh));
    if (hits.length > 0) {
      const s = hits[0].object.userData;
      statusText.innerHTML = `<strong>${s.name}</strong> | Distance: <b>${s.distance_pc} pc</b> | Apparent (m): <b>${s.apparent_m}</b> | Absolute (M): <b>${s.absolute_M}</b>`;
    }
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const observer = observerInput.value.trim();
    const objects = viewingInput.value.trim();
    if (!observer || !objects) return;

    statusText.textContent = `Fetching 3D coordinates for ${objects} from ${observer}...`;
    const API_URL = "https://" + "space-portal." + "onrender.com" + "/api/magnitude-compare";

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ observer, objects }),
      });
      const data = await res.json();
      if (data.error) {
        statusText.textContent = data.error;
        return;
      }
      renderStarsIn3D(data.stars);
      statusText.innerHTML = `Loaded <b>${data.stars.length}</b> object(s) observed from <b>${data.observer}</b>. Click a star or toggle Apparent / Absolute (10 pc).`;
    } catch (err) {
      statusText.textContent = "Backend waking up or unreachable—try clicking Generate again in 10 seconds.";
    }
  });

  function animate() {
    requestAnimationFrame(animate);
    activeStarMeshes.forEach((s) => {
      const goalDist = isAbsoluteMode ? 10.0 : s.visualAppDist;
      const goalScale = isAbsoluteMode
        ? Math.max(0.2, (8 - s.absolute_M) * 0.22)
        : Math.max(0.25, (6 - s.apparent_m) * 0.25);

      s.currentDist += (goalDist - s.currentDist) * 0.08;
      s.currentScale += (goalScale - s.currentScale) * 0.08;

      s.mesh.position.set(s.ux * s.currentDist, s.uy * s.currentDist, s.uz * s.currentDist);
      s.mesh.scale.setScalar(s.currentScale);
    });
    if (controls) controls.update();
    renderer.render(scene, camera);
  }
  animate();
});
