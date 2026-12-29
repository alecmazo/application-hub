import * as THREE from "./vendor/three.module.js";
import { GLTFLoader } from "./vendor/loaders/GLTFLoader.js";
import { OrbitControls } from "./vendor/controls/OrbitControls.js";
import { MeshoptDecoder } from "./vendor/libs/meshopt_decoder.module.js";
import { clipForExercise, sampleClip } from "./animations.js";

const MUSCLE_INDEX = {
  none: 0,
  abs: 1,
  abductors: 2,
  adductors: 3,
  biceps: 4,
  calves: 5,
  chest: 6,
  forearms: 7,
  "front-delts": 8,
  glutes: 9,
  hamstrings: 10,
  lats: 11,
  "lower-back": 12,
  "mid-back": 13,
  neck: 14,
  quads: 15,
  "rear-delts": 16,
  "side-delts": 17,
  traps: 18,
  triceps: 19,
};
const INDEX_MUSCLE = Object.fromEntries(Object.entries(MUSCLE_INDEX).map(([k, v]) => [v, k]));

const ROLE_COLOR = {
  primary: new THREE.Color("#ff5a3c"),
  secondary: new THREE.Color("#f0b13a"),
  stab: new THREE.Color("#3ec6b2"),
  selected: new THREE.Color("#ffe08a"),
  hover: new THREE.Color("#fff4cc"),
};

let shared = null;

export function getViewer() {
  if (!shared) shared = new MuscleViewer();
  return shared;
}

class MuscleViewer {
  constructor() {
    this.ready = null;
    this.container = null;
    this.mode = "browse";
    this.view = "front";
    this.selectedMuscle = null;
    this.hoverMuscle = null;
    this.exercise = null;
    this.heat = null;
    this.demo = false;
    this.clock = new THREE.Clock();
    this.highlight = new Float32Array(20);
    this.targetHighlight = new Float32Array(20);
    this.onPick = null;
    this.bones = {};
    this.rest = {};
    this.model = null;
    this.mesh = null;
    this.clip = null;
    this.yaw = 0;
    this.targetYaw = 0;
    this.raf = 0;
  }

  async mount(container, options = {}) {
    this.container = container;
    this.onPick = options.onPick || null;
    container.classList.add("viewer-host");
    if (!this.canvas) this.createScene();
    if (this.canvas.parentElement !== container) container.appendChild(this.canvas);
    this.resize();
    if (!this.ready) this.ready = this.load();
    this.showLoading(true);
    try {
      await this.ready;
      this.showLoading(false);
    } catch (err) {
      this.showLoading(false, err instanceof Error ? err.message : "Could not load the body model");
      throw err;
    }
    this.start();
    this.resize();
  }

  createScene() {
    this.canvas = document.createElement("canvas");
    this.canvas.className = "body-canvas";
    this.canvas.setAttribute("aria-label", "Interactive muscle figure");
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.05, 20);
    this.camera.position.set(0, 0.95, 3.55);
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enablePan = false;
    this.controls.minDistance = 1.4;
    this.controls.maxDistance = 4.2;
    this.controls.target.set(0, 0.9, 0);
    this.controls.enableDamping = true;
    this.scene.add(new THREE.HemisphereLight(0xfff1dc, 0x2a2118, 1.15));
    const key = new THREE.DirectionalLight(0xffe2c4, 1.35);
    key.position.set(1.4, 2.4, 2.2);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight(0x9ecbff, 0.45);
    rim.position.set(-1.8, 1.4, -1.6);
    this.scene.add(rim);
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.canvas.addEventListener("pointermove", (e) => this.onPointer(e, false));
    this.canvas.addEventListener("pointerleave", () => {
      this.hoverMuscle = null;
      this.canvas.style.cursor = "grab";
    });
    this.canvas.addEventListener("click", (e) => this.onPointer(e, true));
    window.addEventListener("resize", () => this.resize());
  }

  showLoading(on, message) {
    if (!this.container) return;
    let el = this.container.querySelector(".viewer-loading");
    if (on) {
      if (!el) {
        el = document.createElement("div");
        el.className = "viewer-loading";
        this.container.appendChild(el);
      }
      el.textContent = message || "Loading the muscle figure…";
    } else if (el) {
      if (message) el.textContent = message;
      else el.remove();
    }
  }

  async load() {
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const gltf = await loader.loadAsync("models/human-muscles.glb");
    this.model = gltf.scene;
    this.scene.add(this.model);
    this.model.traverse((obj) => {
      if (obj.isBone) {
        this.bones[obj.name] = obj;
        this.rest[obj.name] = obj.quaternion.clone();
      }
      if (obj.isSkinnedMesh || obj.isMesh) this.mesh = obj;
    });
    if (!this.mesh) throw new Error("Body mesh missing");
    this.prepareMesh();
    this.model.position.y = 0;
    this.frameModel(true);
    this.camera.position.set(0, 0.95, 3.4);
    this.createProps();
  }

  createProps() {
    const metal = new THREE.MeshStandardMaterial({ color: "#c5c0b6", metalness: 0.7, roughness: 0.35 });
    const plate = new THREE.MeshStandardMaterial({ color: "#2c2a28", metalness: 0.4, roughness: 0.5 });
    this.bar = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.35, 12), metal);
    shaft.rotation.z = Math.PI / 2;
    this.bar.add(shaft);
    for (const x of [-0.58, 0.58]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 16), plate);
      p.rotation.z = Math.PI / 2;
      p.position.x = x;
      this.bar.add(p);
    }
    this.bar.visible = false;
    this.scene.add(this.bar);
    this.bells = [0, 1].map(() => {
      const g = new THREE.Group();
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.16, 10), metal);
      handle.rotation.z = Math.PI / 2;
      g.add(handle);
      for (const x of [-0.09, 0.09]) {
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), plate);
        head.position.x = x;
        g.add(head);
      }
      g.visible = false;
      this.scene.add(g);
      return g;
    });
  }

  updateProps(prop) {
    if (!this.bar) return;
    const left = this.bones.LeftHand;
    const right = this.bones.RightHand;
    if (!left || !right) return;
    const lp = new THREE.Vector3();
    const rp = new THREE.Vector3();
    left.getWorldPosition(lp);
    right.getWorldPosition(rp);
    this.bar.visible = prop === "bar";
    this.bells.forEach((b) => {
      b.visible = prop === "dumbbells";
    });
    if (prop === "bar") {
      const mid = lp.clone().add(rp).multiplyScalar(0.5);
      this.bar.position.copy(mid);
      this.bar.lookAt(rp);
      this.bar.rotateY(Math.PI / 2);
    } else if (prop === "dumbbells") {
      this.bells[0].position.copy(lp);
      this.bells[1].position.copy(rp);
    }
  }

  prepareMesh() {
    const geo = this.mesh.geometry;
    const pos = geo.attributes.position;
    const ids = new Float32Array(pos.count);
    const head = this.bones.headfront || this.bones.Head;
    const spine = this.bones.Spine || this.bones.Hips;
    const front = new THREE.Vector3();
    if (head && spine) {
      const hp = new THREE.Vector3();
      const sp = new THREE.Vector3();
      head.getWorldPosition(hp);
      spine.getWorldPosition(sp);
      front.subVectors(hp, sp);
    }
    this.frontSign = front.z >= 0 ? 1 : -1;
    const min = { x: Infinity, y: Infinity, z: Infinity };
    const max = { x: -Infinity, y: -Infinity, z: -Infinity };
    for (let i = 0; i < pos.count; i++) {
      min.x = Math.min(min.x, pos.getX(i));
      max.x = Math.max(max.x, pos.getX(i));
      min.y = Math.min(min.y, pos.getY(i));
      max.y = Math.max(max.y, pos.getY(i));
      min.z = Math.min(min.z, pos.getZ(i));
      max.z = Math.max(max.z, pos.getZ(i));
    }
    const nx = (v) => (v - (min.x + max.x) / 2) / Math.max(1e-6, (max.x - min.x) / 2);
    const ny = (v) => (v - min.y) / Math.max(1e-6, max.y - min.y);
    const nz = (v) => (v - (min.z + max.z) / 2) / Math.max(1e-6, (max.z - min.z) / 2);
    for (let i = 0; i < pos.count; i++) {
      ids[i] = MUSCLE_INDEX[classify(nx(pos.getX(i)), ny(pos.getY(i)), nz(pos.getZ(i)), this.frontSign)] || 0;
    }
    geo.setAttribute("muscleId", new THREE.BufferAttribute(ids, 1));
    const mat = this.mesh.material;
    mat.roughness = 0.62;
    mat.metalness = 0.04;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uHighlight = { value: this.highlight };
      shader.uniforms.uPrimary = { value: ROLE_COLOR.primary };
      shader.uniforms.uSecondary = { value: ROLE_COLOR.secondary };
      shader.uniforms.uStab = { value: ROLE_COLOR.stab };
      shader.uniforms.uSelected = { value: ROLE_COLOR.selected };
      shader.uniforms.uHover = { value: ROLE_COLOR.hover };
      shader.uniforms.uSelectedId = { value: 0 };
      shader.uniforms.uHoverId = { value: 0 };
      shader.uniforms.uRoleMode = { value: 1 };
      this.shader = shader;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float muscleId;\nvarying float vMuscleId;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvMuscleId = muscleId;");
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
           varying float vMuscleId;
           uniform float uHighlight[20];
           uniform vec3 uPrimary;
           uniform vec3 uSecondary;
           uniform vec3 uStab;
           uniform vec3 uSelected;
           uniform vec3 uHover;
           uniform float uSelectedId;
           uniform float uHoverId;
           uniform float uRoleMode;`
        )
        .replace(
          "#include <dithering_fragment>",
          `#include <dithering_fragment>
           int id = int(vMuscleId + 0.5);
           float h = 0.0;
           if (id > 0 && id < 20) h = uHighlight[id];
           vec3 tint = uPrimary;
           if (uRoleMode > 1.5) tint = uSecondary;
           if (h > 0.01) {
             gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * 0.35 + tint * 0.95, clamp(h, 0.0, 0.82));
           }
           if (uSelectedId > 0.5 && abs(vMuscleId - uSelectedId) < 0.5) {
             gl_FragColor.rgb = mix(gl_FragColor.rgb, uSelected, 0.38);
           }
           if (uHoverId > 0.5 && abs(vMuscleId - uHoverId) < 0.5) {
             gl_FragColor.rgb = mix(gl_FragColor.rgb, uHover, 0.22);
           }`
        );
    };
    mat.needsUpdate = true;
    this.mesh.frustumCulled = false;
  }

  setView(view, instant = false) {
    this.view = view === "back" ? "back" : "front";
    this.targetYaw = this.view === "back" ? Math.PI : 0;
    if (instant) this.yaw = this.targetYaw;
  }

  showBrowse(selectedMuscle) {
    this.mode = "browse";
    this.demo = false;
    this.exercise = null;
    this.clip = null;
    this.heat = null;
    this.selectedMuscle = selectedMuscle;
    this.resetPose();
    this.updateProps(null);
    this.computeTargets();
  }

  showRoles(exercise, demo = false) {
    this.mode = "roles";
    this.exercise = exercise;
    this.demo = demo;
    this.heat = null;
    this.selectedMuscle = null;
    this.clip = demo ? clipForExercise(exercise) : null;
    if (demo) {
      this.yaw = 0;
      this.targetYaw = 0;
    }
    if (!demo) this.resetPose();
    if (!demo) this.updateProps(null);
    this.computeTargets();
  }

  showHeat(heat) {
    this.mode = "heat";
    this.demo = false;
    this.clip = null;
    this.exercise = null;
    this.heat = heat || {};
    this.resetPose();
    this.computeTargets();
  }

  computeTargets() {
    this.targetHighlight.fill(0);
    if (this.mode === "roles" && this.exercise) {
      for (const m of this.exercise.stabilizers || []) this.targetHighlight[MUSCLE_INDEX[m] || 0] = 0.38;
      for (const m of this.exercise.secondaryMuscles || []) this.targetHighlight[MUSCLE_INDEX[m] || 0] = 0.62;
      for (const m of this.exercise.primaryMuscles || []) this.targetHighlight[MUSCLE_INDEX[m] || 0] = 1;
    } else if (this.mode === "heat" && this.heat) {
      const max = Math.max(0.001, ...Object.values(this.heat));
      for (const [m, v] of Object.entries(this.heat)) {
        this.targetHighlight[MUSCLE_INDEX[m] || 0] = Math.min(1, v / max);
      }
    } else if (this.selectedMuscle) {
      this.targetHighlight[MUSCLE_INDEX[this.selectedMuscle] || 0] = 0.9;
    }
  }

  resetPose() {
    if (!this.model) return;
    this.model.position.set(0, 0, 0);
    this.model.rotation.set(0, this.yaw, 0);
    for (const [name, bone] of Object.entries(this.bones)) {
      if (this.rest[name]) bone.quaternion.copy(this.rest[name]);
    }
  }

  applyPose(pose) {
    this.resetPose();
    const root = pose.root || {};
    if (root.lie) {
      this.model.rotation.x = root.prone ? -Math.PI / 2 : Math.PI / 2;
      this.model.position.y = 0.35;
    }
    this.model.position.x += root.x || 0;
    this.model.position.y += root.y || 0;
    this.model.position.z += root.z || 0;
    const euler = new THREE.Euler();
    const q = new THREE.Quaternion();
    for (const [name, rot] of Object.entries(pose.bones || {})) {
      const bone = this.bones[name];
      if (!bone || !this.rest[name]) continue;
      euler.set(rot[0], rot[1], rot[2]);
      q.setFromEuler(euler);
      bone.quaternion.copy(this.rest[name]).multiply(q);
    }
  }

  onPointer(event, pick) {
    if (!this.mesh || this.demo) return;
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObject(this.mesh, true);
    let muscle = null;
    if (hits[0] && hits[0].face) {
      const ids = this.mesh.geometry.attributes.muscleId;
      const idx = hits[0].face.a;
      muscle = INDEX_MUSCLE[Math.round(ids.getX(idx))] || null;
      if (muscle === "none") muscle = null;
    }
    if (pick) {
      if (muscle && this.onPick) this.onPick(muscle);
    } else {
      this.hoverMuscle = muscle;
      this.canvas.style.cursor = muscle ? "pointer" : "grab";
    }
  }

  frameModel(demo) {
    if (!this.model) return;
    const box = new THREE.Box3().setFromObject(this.model);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const radius = Math.max(size.x, size.y, size.z) * 0.72;
    this.controls.target.lerp(center, 0.18);
    const dist = Math.max(2.2, radius * 2.35);
    const fit = Math.max(3.6, radius * 2.9);
    const side = this.clip?.camera === "side";
    const desired = side
      ? new THREE.Vector3(center.x + fit, center.y + 0.15, center.z + 0.2)
      : new THREE.Vector3(center.x, center.y + 0.05, center.z + fit);
    if (demo) this.camera.position.lerp(desired, 0.22);
    this.camera.lookAt(this.controls.target);
  }

  resize() {
    if (!this.container || !this.renderer) return;
    const w = Math.max(280, this.container.clientWidth || 320);
    const h = Math.max(300, Math.min(520, Math.round(w * 1.05)));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  start() {
    if (this.raf) return;
    const tick = () => {
      this.raf = requestAnimationFrame(tick);
      if (!this.container || this.canvas.parentElement !== this.container) return;
      const dt = Math.min(0.05, this.clock.getDelta());
      this.yaw += (this.targetYaw - this.yaw) * (1 - Math.exp(-dt * 8));
      for (let i = 0; i < this.highlight.length; i++) {
        this.highlight[i] += (this.targetHighlight[i] - this.highlight[i]) * (1 - Math.exp(-dt * 10));
      }
      if (this.demo && this.clip) {
        const pose = sampleClip(this.clip, this.clock.elapsedTime);
        this.applyPose(pose);
        this.model.updateMatrixWorld(true);
        this.updateProps(pose.prop);
        this.frameModel(true);
      } else if (this.model) {
        this.model.rotation.y = this.yaw;
        this.updateProps(null);
      }
      if (this.shader) {
        this.shader.uniforms.uSelectedId.value = MUSCLE_INDEX[this.selectedMuscle] || 0;
        this.shader.uniforms.uHoverId.value = MUSCLE_INDEX[this.hoverMuscle] || 0;
      }
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
    };
    tick();
  }
}

function classify(x, y, z, frontSign) {
  const side = Math.abs(x);
  const front = z * frontSign;
  if (y > 0.9) return "neck";
  if (y > 0.8 && side < 0.22) return front < 0 ? "traps" : "neck";
  if (y > 0.74 && y < 0.86 && side > 0.22 && side < 0.48) {
    if (front > 0.15) return "front-delts";
    if (front < -0.15) return "rear-delts";
    return "side-delts";
  }
  if (y > 0.66 && y < 0.8 && side < 0.28) return front >= 0 ? "chest" : "mid-back";
  if (y > 0.58 && y < 0.74 && side > 0.18 && side < 0.42 && front < 0.05) return "lats";
  if (y > 0.52 && y < 0.68 && side < 0.22) return front >= 0 ? "abs" : "lower-back";
  if (y > 0.58 && y < 0.78 && side > 0.4 && side < 0.72) return front >= -0.05 ? "biceps" : "triceps";
  if (y > 0.42 && y < 0.62 && side > 0.55) return "forearms";
  if (y > 0.46 && y < 0.58 && side < 0.34) return front < 0 ? "glutes" : "abs";
  if (y > 0.24 && y < 0.5 && side > 0.04 && side < 0.38) {
    if (side < 0.12) return "adductors";
    if (side > 0.28) return "abductors";
    return front >= 0 ? "quads" : "hamstrings";
  }
  if (y > 0.04 && y < 0.26 && side > 0.04 && side < 0.34) return "calves";
  if (y > 0.8 && side < 0.28 && front < 0) return "traps";
  return "none";
}
