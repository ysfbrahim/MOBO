// Import the THREE.js library
import * as THREE from "https://cdn.skypack.dev/three@0.129.0/build/three.module.js";
import { OrbitControls } from "https://cdn.skypack.dev/three@0.129.0/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "https://cdn.skypack.dev/three@0.129.0/examples/jsm/loaders/GLTFLoader.js";

// === SCENE SETUP ===
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
	50,
	window.innerWidth / window.innerHeight,
	0.1,
	1000
);
camera.position.set(0, 5, 10); // start with a safe position

const renderer = new THREE.WebGLRenderer({ alpha: true });
const container = document.getElementById("pc1");
if (!container) {
	throw new Error('Container element with id "pc1" not found.');
}
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(
	container.clientWidth || window.innerWidth,
	container.clientHeight || window.innerHeight
);
container.appendChild(renderer.domElement);

// === LIGHTS ===
const topLight = new THREE.DirectionalLight(0xffffff, 1);
topLight.position.set(10, 10, 10);
scene.add(topLight);

const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
scene.add(ambientLight);

// Soft fill light
const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 1.2);
hemiLight.position.set(0, 20, 0);
scene.add(hemiLight);

// Directional light for shadows
const dirLight = new THREE.DirectionalLight(0xffffff, 2);
dirLight.position.set(10, 10, 10);
dirLight.castShadow = true;
scene.add(dirLight);

// === CONTROLS ===
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enableZoom = true;
controls.minDistance = 1;
controls.maxDistance = 50;
controls.minPolarAngle = 0;
controls.enablePan = false;
controls.screenSpacePanning = false;
// Make right mouse button rotate too (avoid right-click pan)
controls.mouseButtons = {
	LEFT: THREE.MOUSE.ROTATE,
	MIDDLE: THREE.MOUSE.DOLLY,
	RIGHT: THREE.MOUSE.ROTATE,
};

// === LOAD MODEL ===
const loader = new GLTFLoader();
const objToRender = "lain_li_pc_case";

loader.load(
	`./models/${objToRender}/scene.gltf`,
	function (gltf) {
		const object = gltf.scene;
		scene.add(object);

		object.traverse((child) => {
			if (child.isMesh && child.material.map) {
				child.material.map.anisotropy =
					renderer.capabilities.getMaxAnisotropy();
				child.material.map.minFilter = THREE.LinearMipMapLinearFilter;
				child.material.map.magFilter = THREE.LinearFilter;
				child.material.map.needsUpdate = true;
			}
		});

		console.log("✅ Model loaded:", object);

		// Compute bounding box
		const box = new THREE.Box3().setFromObject(object);
		const size = box.getSize(new THREE.Vector3());
		const center = box.getCenter(new THREE.Vector3());
		console.log("📦 Model size:", size);
		console.log("🎯 Model center:", center);

		// Frame the model
		const maxDim = Math.max(size.x, size.y, size.z);
		const fov = camera.fov * (Math.PI / 180);
		let cameraZ = Math.abs(maxDim / 2 / Math.tan(fov / 2));

		camera.position.set(0, 0, cameraZ * 2); // 👈 straight on, from front
		camera.near = maxDim / 100;
		camera.far = maxDim * 100;
		camera.updateProjectionMatrix();

		controls.target.copy(center);
		controls.update();
	},
	function (xhr) {
		console.log(Math.round((xhr.loaded / xhr.total) * 100) + "% loaded");
	},
	function (error) {
		console.error("❌ Error loading model:", error);
	}
);

// === ANIMATE ===
function animate() {
	requestAnimationFrame(animate);
	controls.update();
	renderer.render(scene, camera);
}
animate();

// === RESIZE HANDLER ===
window.addEventListener("resize", () => {
	const width = container.clientWidth || window.innerWidth;
	const height = container.clientHeight || window.innerHeight;
	camera.aspect = width / height;
	camera.updateProjectionMatrix();
	renderer.setSize(width, height);
});
