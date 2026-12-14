/**
 * The 3D cube: rendering, orientation, sticker visibility, highlights and picking.
 * Knows nothing about questions or scoring; the trainer drives it by sticker id.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { COLORS, VISIBILITY_MIN_COS } from '../config.js';
import { FACE_NORMALS } from '../stickers.js';
import { roundedSquare, roundedFrame } from './shapes.js';
import { attachDragRotate } from './dragRotate.js';
import { labelTexture } from './labelTextures.js';

const BACKGROUND = 0x0c0e13;
const BODY_COLOR = 0x0b0b0d;
const CUBIE_SIZE = 0.97;
const STICKER_SIZE = 0.84;
const STICKER_LIFT = 0.488;   // distance from cubie centre to sticker plane
const RING_LIFT = 0.008;      // rings float just above the sticker
const LABEL_LIFT = 0.004;     // letters sit between the sticker and the rings
const LABEL_SIZE = 0.74;
const DIMMED_BRIGHTNESS = 0.16;
const FIT_RADIUS = 2.75;      // bounding sphere of the cube plus highlight rings
const DRAG_SPEED = 3.2;       // radians per stage-size of drag

const X_AXIS = new THREE.Vector3(1, 0, 0);
const Y_AXIS = new THREE.Vector3(0, 1, 0);
const Z_AXIS = new THREE.Vector3(0, 0, 1);

/**
 * Which way is "up" for letters on each face, so they read the way the face
 * is drawn on a flat cube net: side faces upright, U with F at the bottom,
 * D with F at the top.
 */
const LABEL_UP = { U: [0, 0, -1], D: [0, 0, 1], F: [0, 1, 0], B: [0, 1, 0], R: [0, 1, 0], L: [0, 1, 0] };

export function isWebGLAvailable() {
  try {
    const canvas = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch {
    return false;
  }
}

export class CubeView {
  /** Called with the tapped sticker id, or null when the tap missed the stickers. */
  onTap = null;
  /** Called when the mouse moves onto another sticker (id) or off the stickers (null). */
  onHover = null;

  /** @type {Map<string, {def, mesh, material, baseColor, normal}>} */
  #stickers = new Map();
  #pickables = [];       // sticker meshes + cubie bodies (bodies stop picks through gaps)
  #rings = [];
  #pulsingId = null;
  #hoveredId = null;
  #labels = new Map();   // sticker id -> label mesh (created on first use)
  #markers = new Map();  // sticker id -> marker frame (created on first use)
  #frameGeometry = new THREE.ShapeGeometry(roundedFrame(1.0, 0.17, 0.76, 0.1), 6);

  /**
   * @param {HTMLElement} container  element the canvas fills
   * @param {import('../stickers.js').StickerDef[]} stickerDefs
   */
  constructor(container, stickerDefs) {
    this.container = container;

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setClearColor(BACKGROUND);
    container.prepend(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    this.camera.position.set(0, 0, 12);
    this.#addLights();

    this.cube = new THREE.Group();
    this.scene.add(this.cube);
    this.#buildCubies();
    this.#buildStickers(stickerDefs);
    this.#rings = [this.#createRing(), this.#createRing()];

    this.raycaster = new THREE.Raycaster();
    attachDragRotate(this.renderer.domElement, {
      onDrag: (dx, dy) => this.#rotateByDrag(dx, dy),
      onTap: (x, y) => this.onTap?.(this.stickerIdAt(x, y)),
      onHover: (x, y) => this.#updateHover(x === null ? null : this.stickerIdAt(x, y)),
    });

    new ResizeObserver(() => this.#fitToContainer()).observe(container);
    this.#fitToContainer();
    this.randomizeOrientation();
    this.renderer.setAnimationLoop((time) => this.#renderFrame(time));
  }

  // ---------------------------------------------------------------- orientation

  /**
   * One of the 24 cube orientations, then a yaw and pitch so a corner points
   * roughly at the viewer and three faces show. Pitch is upward 80% of the time.
   */
  randomizeOrientation() {
    const faceNormals = Object.values(FACE_NORMALS);
    const up = new THREE.Vector3(...faceNormals[randomInt(6)]);
    const turnFaceUp = new THREE.Quaternion().setFromUnitVectors(up, Y_AXIS);
    const spin = new THREE.Quaternion().setFromAxisAngle(Y_AXIS, randomInt(4) * Math.PI / 2);
    const yaw = new THREE.Quaternion().setFromAxisAngle(Y_AXIS, degrees(25 + Math.random() * 35) * randomSign());
    const pitch = new THREE.Quaternion().setFromAxisAngle(X_AXIS, degrees(22 + Math.random() * 16) * (Math.random() < 0.8 ? 1 : -1));

    this.cube.quaternion.copy(pitch).multiply(yaw).multiply(spin).multiply(turnFaceUp);
    this.cube.updateMatrixWorld(true);
  }

  /** The textbook view: U on top, F in front, R to the right, all three upright. */
  setStandardOrientation() {
    const yaw = new THREE.Quaternion().setFromAxisAngle(Y_AXIS, degrees(-35));
    const pitch = new THREE.Quaternion().setFromAxisAngle(X_AXIS, degrees(25));
    this.cube.quaternion.copy(pitch).multiply(yaw);
    this.cube.updateMatrixWorld(true);
  }

  /**
   * Turns the cube so the piece the sticker belongs to points at the viewer
   * (fallback for tiny pools). Aiming the piece, not the sticker, keeps all of
   * the piece's stickers in view: about 55° off-axis for a corner, 45° for an edge.
   */
  turnPieceToViewer(id) {
    const { def } = this.#stickers.get(id);
    const pieceDirection = new THREE.Vector3(...def.position).normalize().applyQuaternion(this.cube.quaternion);
    this.cube.quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(pieceDirection, Z_AXIS));
    this.cube.updateMatrixWorld(true);
  }

  /**
   * A sticker counts as visible when its outward normal points toward the camera.
   * The cube is convex, so an outer sticker facing the camera can never be hidden
   * behind another part of the cube. The direction is measured from the sticker
   * itself to the camera (not one global view axis), so perspective is respected.
   */
  isVisible(id) {
    const sticker = this.#stickers.get(id);
    const position = sticker.mesh.getWorldPosition(new THREE.Vector3());
    const toCamera = this.camera.position.clone().sub(position).normalize();
    return this.#worldNormal(sticker).dot(toCamera) > VISIBILITY_MIN_COS;
  }

  // ---------------------------------------------------------------- appearance

  /** Darkens every sticker for which isDimmed(def) returns true; restores the rest. */
  setDimmed(isDimmed) {
    for (const sticker of this.#stickers.values()) {
      sticker.material.color.copy(sticker.baseColor);
      if (isDimmed(sticker.def)) sticker.material.color.multiplyScalar(DIMMED_BRIGHTNESS);
    }
  }

  /** Makes one sticker glow and pulse (null to stop). */
  setPulsing(id) {
    if (this.#pulsingId) {
      this.#stickers.get(this.#pulsingId).material.emissive.setHex(0x000000);
    }
    this.#pulsingId = id;
    if (id) {
      const sticker = this.#stickers.get(id);
      sticker.material.emissive.copy(sticker.baseColor);
    }
  }

  /**
   * Draws a coloured frame around a sticker.
   * @param {0|1} slot  two frames are available (e.g. "correct" and "you tapped")
   */
  showRing(slot, id, color) {
    const ring = this.#rings[slot];
    this.#placeOnSticker(ring, this.#stickers.get(id), RING_LIFT);
    ring.material.color.setHex(color);
    ring.visible = true;
  }

  clearHighlights() {
    this.setPulsing(null);
    for (const ring of this.#rings) ring.visible = false;
  }

  /**
   * Draws text on stickers, e.g. their letters in the scheme editor.
   * @param {Map<string, {text: string, badge: string|null}>|null} labels
   *        by sticker id; stickers not in the map (or null for all) show no label
   */
  setLabels(labels) {
    for (const [id, mesh] of this.#labels) {
      if (!labels?.has(id)) mesh.visible = false;
    }
    if (!labels) return;
    for (const [id, { text, badge }] of labels) {
      const mesh = this.#labels.get(id) ?? this.#createLabel(id);
      mesh.material.map = labelTexture(text, badge);
      mesh.material.needsUpdate = true;
      mesh.visible = true;
    }
  }

  /**
   * Static coloured frames around stickers, e.g. conflicts in the scheme editor.
   * @param {Map<string, number>} colors  sticker id -> colour; others get no frame
   */
  setMarkers(colors) {
    for (const [id, frame] of this.#markers) {
      if (!colors.has(id)) frame.visible = false;
    }
    for (const [id, color] of colors) {
      const frame = this.#markers.get(id) ?? this.#createMarker(id);
      frame.material.color.setHex(color);
      frame.visible = true;
    }
  }

  // ---------------------------------------------------------------- picking

  /** The sticker id under a screen point, or null for empty space / plastic / gaps. */
  stickerIdAt(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const [nearest] = this.raycaster.intersectObjects(this.#pickables, false);
    return nearest?.object.userData.stickerId ?? null;
  }

  // ---------------------------------------------------------------- construction

  #addLights() {
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.75));
    const key = new THREE.DirectionalLight(0xffffff, 0.85);
    key.position.set(3, 5, 9);
    const fill = new THREE.DirectionalLight(0xffffff, 0.3);
    fill.position.set(-6, -3, 4);
    this.scene.add(key, fill);
  }

  #buildCubies() {
    const geometry = new RoundedBoxGeometry(CUBIE_SIZE, CUBIE_SIZE, CUBIE_SIZE, 3, 0.09);
    const material = new THREE.MeshStandardMaterial({ color: BODY_COLOR, roughness: 0.55 });
    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          if (!x && !y && !z) continue;
          const body = new THREE.Mesh(geometry, material);
          body.position.set(x, y, z);
          this.cube.add(body);
          this.#pickables.push(body);
        }
      }
    }
  }

  #buildStickers(stickerDefs) {
    const geometry = new THREE.ShapeGeometry(roundedSquare(STICKER_SIZE, 0.13), 6);
    for (const def of stickerDefs) {
      const normal = new THREE.Vector3(...def.normal);
      const baseColor = new THREE.Color(COLORS[def.face].hex);
      const material = new THREE.MeshStandardMaterial({ color: baseColor.clone(), roughness: 0.4 });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(...def.position).addScaledVector(normal, STICKER_LIFT);
      mesh.quaternion.setFromUnitVectors(Z_AXIS, normal);   // shapes are drawn facing +Z
      mesh.userData.stickerId = def.id;
      this.cube.add(mesh);
      this.#pickables.push(mesh);
      this.#stickers.set(def.id, { def, mesh, material, baseColor, normal });
    }
  }

  #createRing() {
    const material = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });
    const ring = new THREE.Mesh(this.#frameGeometry, material);
    ring.visible = false;
    ring.renderOrder = 3;
    this.cube.add(ring);
    return ring;
  }

  #createMarker(id) {
    const material = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false });
    const frame = new THREE.Mesh(this.#frameGeometry, material);
    this.#placeOnSticker(frame, this.#stickers.get(id), RING_LIFT);
    frame.renderOrder = 2;   // under the hover/selection rings
    this.cube.add(frame);
    this.#markers.set(id, frame);
    return frame;
  }

  #createLabel(id) {
    const sticker = this.#stickers.get(id);
    const material = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });
    const label = new THREE.Mesh(new THREE.PlaneGeometry(LABEL_SIZE, LABEL_SIZE), material);
    label.position.copy(sticker.mesh.position).addScaledVector(sticker.normal, LABEL_LIFT);
    // Orient the plane so the text's up matches LABEL_UP for this face.
    const up = new THREE.Vector3(...LABEL_UP[sticker.def.face]);
    const right = new THREE.Vector3().crossVectors(up, sticker.normal);
    label.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, sticker.normal));
    label.renderOrder = 1;
    this.cube.add(label);
    this.#labels.set(id, label);
    return label;
  }

  #placeOnSticker(object, sticker, lift) {
    object.position.copy(sticker.mesh.position).addScaledVector(sticker.normal, lift);
    object.quaternion.copy(sticker.mesh.quaternion);
  }

  #updateHover(id) {
    if (id === this.#hoveredId) return;
    this.#hoveredId = id;
    this.onHover?.(id);
  }

  // ---------------------------------------------------------------- per frame

  #renderFrame(time) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 0.008);
    if (this.#pulsingId) {
      this.#stickers.get(this.#pulsingId).material.emissiveIntensity = 0.12 + 0.3 * pulse;
    }
    for (const ring of this.#rings) {
      if (ring.visible) ring.material.opacity = 0.55 + 0.45 * pulse;
    }
    this.renderer.render(this.scene, this.camera);
  }

  #rotateByDrag(dx, dy) {
    const stageSize = Math.min(this.container.clientWidth, this.container.clientHeight);
    const axis = new THREE.Vector3(dy, dx, 0).normalize();
    const angle = Math.hypot(dx, dy) * DRAG_SPEED / stageSize;
    this.cube.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(axis, angle));
  }

  #fitToContainer() {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (!width || !height) return;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    // Fit the cube's bounding sphere into whichever field of view is narrower.
    const verticalFov = THREE.MathUtils.degToRad(this.camera.fov);
    const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * this.camera.aspect);
    this.camera.position.z = FIT_RADIUS / Math.sin(Math.min(verticalFov, horizontalFov) / 2);
    this.camera.updateProjectionMatrix();
  }

  #worldNormal(sticker) {
    return sticker.normal.clone().applyQuaternion(this.cube.quaternion);
  }
}

const degrees = THREE.MathUtils.degToRad;
const randomInt = (n) => Math.floor(Math.random() * n);
const randomSign = () => (Math.random() < 0.5 ? -1 : 1);
