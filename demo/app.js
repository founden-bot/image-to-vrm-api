// A whole app in one file: it shows an avatar, moves its mouth with your voice, and swaps in the avatar made from your picture.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { VRMLoaderPlugin, VRMUtils } from "@pixiv/three-vrm";

const API = new URLSearchParams(location.search).get("api") ?? "https://almighty.you/api/v1/characters";
const SAMPLE = "https://almighty.you/samples/avatars/singer.vrm"; // a finished avatar, free to use with credit to Almighty
const $ = (id) => document.getElementById(id);

// ---- The stage ------------------------------------------------------------------------------------------------------
const canvas = $("stage");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene();
scene.background = new THREE.Color("#ffffff");
const light = new THREE.DirectionalLight("#ffffff", 2);
light.position.set(0.5, 1.5, 2);
scene.add(light, new THREE.AmbientLight("#ffffff", 1.6));
const camera = new THREE.PerspectiveCamera(22, 4 / 5, 0.1, 20);

let vrm = null;
async function show(url) {
  const loader = new GLTFLoader();
  loader.register((parser) => new VRMLoaderPlugin(parser));
  const next = (await loader.loadAsync(url)).userData.vrm;
  VRMUtils.rotateVRM0(next); // VRM 0.x looks the other way than 1.0
  if (vrm) {
    scene.remove(vrm.scene);
    VRMUtils.deepDispose(vrm.scene);
  }
  vrm = next;
  scene.add(vrm.scene);
  // Out of the T-pose it is delivered in, and the camera at the height of its head.
  const down = vrm.meta.metaVersion === "0" ? 1.2 : -1.2;
  vrm.humanoid.getNormalizedBoneNode("leftUpperArm").rotation.z = down;
  vrm.humanoid.getNormalizedBoneNode("rightUpperArm").rotation.z = -down;
  vrm.update(0);
  const head = vrm.humanoid.getNormalizedBoneNode("head").getWorldPosition(new THREE.Vector3());
  camera.position.set(0, head.y - 0.02, 1.9);
  camera.lookAt(0, head.y - 0.06, 0);
}

// ---- Its face: it blinks by itself and speaks when you do -----------------------------------------------------------
let loudness = () => 0;
$("mic").addEventListener("click", async () => {
  const audio = new AudioContext();
  const ears = audio.createAnalyser();
  audio.createMediaStreamSource(await navigator.mediaDevices.getUserMedia({ audio: true })).connect(ears);
  const wave = new Float32Array(ears.fftSize);
  loudness = () => {
    ears.getFloatTimeDomainData(wave);
    return Math.min(1, Math.hypot(...wave) / Math.sqrt(wave.length) * 9);
  };
  $("mic").textContent = "Listening";
});

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const { clientWidth: w, clientHeight: h } = canvas;
  if (canvas.width !== Math.round(w * renderer.getPixelRatio())) renderer.setSize(w, h, false);
  const passed = clock.getDelta();
  if (vrm) {
    const time = clock.elapsedTime;
    vrm.expressionManager.setValue("blink", Math.max(0, 1 - Math.abs((time % 4) - 0.1) * 10));
    vrm.expressionManager.setValue("aa", loudness());
    vrm.humanoid.getNormalizedBoneNode("head").rotation.y = Math.sin(time * 0.6) * 0.12;
    vrm.update(passed);
  }
  renderer.render(scene, camera);
});

// ---- The avatar from the visitor's own picture ----------------------------------------------------------------------
$("form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData();
  form.set("picture", $("picture").files[0]);
  form.set("made_for", "vrm");
  form.set("language", navigator.language);
  const answer = await fetch(API, { method: "POST", body: form });
  const order = await answer.json();
  $("order").hidden = false;
  if (!answer.ok) return void ($("status").textContent = order.error);
  $("open").href = order.open_url;

  const timer = setInterval(async () => {
    const now = await (await fetch(order.status_url)).json();
    $("status").textContent = now.status.replaceAll("_", " ");
    if (["let_go", "refunded", "expired"].includes(now.status)) clearInterval(timer);
    if (now.status !== "ready") return;
    clearInterval(timer);
    await show(now.files.find((file) => file.name.endsWith("-vrm1.vrm")).url);
  }, Number(new URLSearchParams(location.search).get("poll") ?? 15) * 1000);
});

await show(SAMPLE);
window.ready = true;
