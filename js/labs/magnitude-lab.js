// js/labs/magnitude-lab.js
import * as THREE from 'https://unpkg.com';
import { OrbitControls } from 'https://unpkg.com';

export function initMagnitudeLab(containerId, toggleBtnId, statusTextId) {
    const container = document.getElementById(containerId);
    const toggleBtn = document.getElementById(toggleBtnId);
    const statusText = document.getElementById(statusTextId);
    if (!container) return;

    container.innerHTML = ''; // Clear previous canvas if re-initialized

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050814);

    const camera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 0.1, 1000);
    camera.position.set(0, 14, 26);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    // Observer (Earth / Sun reference point) at center
    const earthGeo = new THREE.SphereGeometry(0.6, 24, 24);
    const earthMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const earth = new THREE.Mesh(earthGeo, earthMat);
    scene.add(earth);

    // 10-Parsec Reference Ring (Scaled to radius = 10 units in Three.js)
    const ringGeo = new THREE.RingGeometry(9.9, 10.1, 64);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x64748b, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    scene.add(ring);

    // Real astronomical star data: Apparent (m), Absolute (M), Distance in parsecs (d)
    const starsData = [
        { name: "Sirius", m: -1.46, M: 1.42, d: 2.64, angle: 0.4, color: 0xa5f3fc },
        { name: "Proxima Centauri", m: 11.13, M: 15.60, d: 1.30, angle: 2.1, color: 0xf87171 },
        { name: "Betelgeuse", m: 0.42, M: -5.85, d: 168.0, angle: 3.8, color: 0xfb923c },
        { name: "Rigel", m: 0.13, M: -7.84, d: 260.0, angle: 5.2, color: 0x60a5fa }
    ];

    const starMeshes = starsData.map(star => {
        // Log-compressed visual distance so far stars fit nicely on screen
        const apparentDist = Math.log10(star.d + 1) * 10;
        const targetX = Math.cos(star.angle) * apparentDist;
        const targetZ = Math.sin(star.angle) * apparentDist;

        const geo = new THREE.SphereGeometry(1, 24, 24);
        const mat = new THREE.MeshBasicMaterial({ color: star.color });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(targetX, 0, targetZ);

        // Visual size proportional to Apparent Magnitude initially
        const appScale = Math.max(0.25, (6 - star.m) * 0.25);
        mesh.scale.setScalar(appScale);

        scene.add(mesh);
        return { ...star, mesh, apparentDist, currentDist: apparentDist, currentScale: appScale };
    });

    let isAbsoluteMode = false;

    toggleBtn.onclick = () => {
        isAbsoluteMode = !isAbsoluteMode;
        toggleBtn.textContent = isAbsoluteMode
            ? "Mode: ABSOLUTE Magnitude (All at 10 pc) — Click for Apparent"
            : "Mode: APPARENT Magnitude (True Distance) — Click for 10 pc";
        statusText.innerHTML = isAbsoluteMode
            ? "<strong>10-Parsec Standard Ring Active:</strong> Notice how <b>Rigel (M = -7.84)</b> and <b>Betelgeuse (M = -5.85)</b> now dwarf <b>Sirius (M = +1.42)</b> once distance is equalized!"
            : "<strong>Earth Observer View:</strong> <b>Sirius (m = -1.46)</b> looks brightest because it is only 2.64 pc away, even though Rigel is intrinsically 60,000x more luminous.";
    };

    function animate() {
        requestAnimationFrame(animate);

        starMeshes.forEach(s => {
            const goalDist = isAbsoluteMode ? 10.0 : s.apparentDist;
            const goalScale = isAbsoluteMode
                ? Math.max(0.2, (8 - s.M) * 0.22)   // Brightness at 10 parsecs (Absolute)
                : Math.max(0.25, (6 - s.m) * 0.25); // Brightness from Earth (Apparent)

            s.currentDist += (goalDist - s.currentDist) * 0.08;
            s.currentScale += (goalScale - s.currentScale) * 0.08;

            s.mesh.position.x = Math.cos(s.angle) * s.currentDist;
            s.mesh.position.z = Math.sin(s.angle) * s.currentDist;
            s.mesh.scale.setScalar(s.currentScale);
        });

        controls.update();
        renderer.render(scene, camera);
    }
    animate();
}
