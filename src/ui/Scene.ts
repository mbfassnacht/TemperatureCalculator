import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import cupModelUrl from '../assets/models/cup.glb?url';
import type { Slice } from '../scenarios';
import { BAR_SIZE } from '../sim/bar';
import { CUP_SIZE } from '../sim/cylinder';
import { temperatureAt } from '../sim/queries';
import { PLANE_AXES, type Axis, type Simulation } from '../sim/types';
import { temperatureRGB } from '../utils/temperatureColor';

export interface Position {
  x: number;
  y: number;
  z: number;
}

export interface SceneOptions {
  /** Element the view is drawn into; the view follows its size. */
  host: HTMLElement;
  model: 'bar' | 'cup';
  sim: Simulation;
  slice: Slice;
  /** Called with a point inside the body when the user clicks on it. */
  onPick(position: Position): void;
}

/** Spacing of the vertices on the cut plane; finer than the grid so colours blend smoothly. */
const SLICE_RESOLUTION = 0.25;
/** A press that moves further than this many pixels is a camera drag, not a click. */
const CLICK_TOLERANCE = 5;
const STEAM_PUFFS = 28;

interface Puff {
  sprite: THREE.Sprite;
  /** Seconds since the puff left the surface. */
  age: number;
  lifetime: number;
  origin: THREE.Vector2;
  drift: number;
}

/**
 * 3D view of the simulated body. Everything is placed in simulation
 * coordinates, so a vertex position can be passed straight to the solver:
 *
 * - a cloud of points on the interior grid nodes, coloured by temperature
 * - a movable cut plane showing the temperatures across the body
 * - a marker on the point being inspected
 */
export class Scene {
  private readonly renderer = new THREE.WebGLRenderer({ antialias: true });
  private readonly camera = new THREE.PerspectiveCamera(50, 1, 1, 5000);
  private readonly scene = new THREE.Scene();
  private readonly controls = new OrbitControls(this.camera, this.renderer.domElement);
  private readonly resizeObserver = new ResizeObserver(() => this.resize());
  private readonly dotTexture = createDotTexture();

  /** Geometries whose vertex colours follow the temperature field. */
  private readonly painted = new Set<THREE.BufferGeometry>();
  private readonly sliceMesh = new THREE.Mesh(
    new THREE.BufferGeometry(),
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
  );
  private readonly marker = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 24, 16),
    // Drawn on top of everything so it stays visible inside the body.
    new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false }),
  );
  /** Invisible solid used to find where a click enters and leaves the body. */
  private readonly pickVolume: THREE.Mesh;
  private readonly puffs: Puff[] = [];

  private sim: Simulation;
  private time = 0;
  private lastFrame = 0;
  private destroyed = false;

  constructor(private readonly options: SceneOptions) {
    this.sim = options.sim;
    this.renderer.setPixelRatio(window.devicePixelRatio);
    options.host.prepend(this.renderer.domElement);

    this.pickVolume = options.model === 'bar' ? this.addBar() : this.addCup();
    this.addVolumePoints();

    this.marker.visible = false;
    this.marker.renderOrder = 10;
    this.scene.add(this.sliceMesh, this.marker);
    this.setSlice(options.slice);
    this.repaint();

    // Light intensities are the original ones scaled by π, since three.js
    // switched to physical light units.
    const fill = new THREE.DirectionalLight(0xffffff, 0.3 * Math.PI);
    fill.position.set(50, -100, 150);
    const key = new THREE.DirectionalLight(0xffffff, 0.8 * Math.PI);
    key.position.set(-200, 200, -100);
    this.scene.add(fill, key, new THREE.AmbientLight(0x2e2e2e, Math.PI));

    this.controls.update();
    this.listenForClicks();
    this.resizeObserver.observe(options.host);
    this.renderer.setAnimationLoop((now) => this.frame(now));
  }

  setSimulation(sim: Simulation): void {
    this.sim = sim;
    this.repaint();
  }

  setTime(time: number): void {
    this.time = time;
    this.repaint();
  }

  /** Moves the cut plane. It is hidden when the plane misses the body. */
  setSlice(slice: Slice): void {
    const geometry = buildSliceGeometry(this.sim, slice);
    this.painted.delete(this.sliceMesh.geometry);
    this.sliceMesh.geometry.dispose();
    this.sliceMesh.visible = geometry !== undefined;
    if (geometry) {
      this.sliceMesh.geometry = geometry;
      this.painted.add(geometry);
      this.paint(geometry);
    }
  }

  /** Marks the inspected point. */
  setPoint({ x, y, z }: Position): void {
    this.marker.position.set(x, y, z);
    this.marker.visible = true;
  }

  destroy(): void {
    this.destroyed = true;
    this.renderer.setAnimationLoop(null);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.pickVolume.geometry.dispose();
    (this.pickVolume.material as THREE.Material).dispose();
    this.scene.traverse((object) => {
      if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
        object.geometry.dispose();
        object.material.dispose();
      } else if (object instanceof THREE.Sprite) {
        object.material.map?.dispose();
        object.material.dispose();
      }
    });
    this.dotTexture.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  private addBar(): THREE.Mesh {
    const { x, y, z } = BAR_SIZE;
    // One corner on the origin, so scene coordinates match the simulation's.
    const box = new THREE.BoxGeometry(x, y, z).translate(x / 2, y / 2, z / 2);
    const outline = new THREE.LineSegments(
      new THREE.EdgesGeometry(box),
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 }),
    );
    this.scene.add(outline);

    this.camera.position.set(17, 10, 16);
    this.controls.target.set(x / 2, y / 2, z / 2);
    return new THREE.Mesh(box, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  }

  private addCup(): THREE.Mesh {
    const { radius, height } = CUP_SIZE;

    new GLTFLoader().load(cupModelUrl, (gltf) => {
      if (this.destroyed) return;
      const ceramic = new THREE.MeshStandardMaterial({
        color: 0xf4f1ea,
        roughness: 0.35,
        // See-through, so the temperatures inside stay visible.
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      gltf.scene.traverse((object) => {
        if (object instanceof THREE.Mesh) object.material = ceramic;
      });
      // The model is as wide and tall as the simulated cylinder on the
      // outside; enlarge it so the coffee fills its inside instead.
      gltf.scene.scale.setScalar(1.1);
      gltf.scene.position.y = -0.22;
      this.scene.add(gltf.scene);
    });

    // Surface of the coffee. The very top of the cylinder is held at ambient
    // temperature, so it is tinted with the temperatures one grid step below.
    const surface = buildGrid(16, 64, (ring, angle) => {
      const theta = angle * 2 * Math.PI;
      return [ring * radius * Math.cos(theta), height, ring * radius * Math.sin(theta)];
    });
    surface.userData.sampleOffsetY = -this.sim.step;
    this.painted.add(surface);
    this.scene.add(
      new THREE.Mesh(
        surface,
        new THREE.MeshBasicMaterial({
          vertexColors: true,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.8,
        }),
      ),
    );

    const steamTexture = createSteamTexture();
    for (let i = 0; i < STEAM_PUFFS; i++) {
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: steamTexture, transparent: true, depthWrite: false }),
      );
      const angle = Math.random() * 2 * Math.PI;
      const distance = Math.sqrt(Math.random()) * radius * 0.7;
      const lifetime = 2.5 + Math.random() * 2;
      this.puffs.push({
        sprite,
        // Start part-way through so the steam is already rising on the first frame.
        age: Math.random() * lifetime,
        lifetime,
        origin: new THREE.Vector2(distance * Math.cos(angle), distance * Math.sin(angle)),
        drift: Math.random() * 2 * Math.PI,
      });
      this.scene.add(sprite);
    }

    // The handle points along +z; look from the side so it shows in profile.
    this.camera.position.set(-34, height / 2 + 14, 12);
    this.controls.target.set(0, height / 2 + 1, 0);

    const cylinder = new THREE.CylinderGeometry(radius, radius, height, 48).translate(
      0,
      height / 2,
      0,
    );
    return new THREE.Mesh(cylinder, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  }

  /** One point per interior grid node; the boundary nodes never change temperature. */
  private addVolumePoints(): void {
    const { bounds, step } = this.sim;
    const positions: number[] = [];
    for (let x = bounds.x[0] + step; x < bounds.x[1]; x += step)
      for (let y = bounds.y[0] + step; y < bounds.y[1]; y += step)
        for (let z = bounds.z[0] + step; z < bounds.z[1]; z += step)
          if (this.sim.contains(x, y, z)) positions.push(x, y, z);

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    this.painted.add(geometry);
    this.scene.add(
      new THREE.Points(
        geometry,
        new THREE.PointsMaterial({
          size: 0.17,
          map: this.dotTexture,
          alphaTest: 0.5,
          vertexColors: true,
        }),
      ),
    );
  }

  private repaint(): void {
    for (const geometry of this.painted) this.paint(geometry);
  }

  /** Colours every vertex of `geometry` by the temperature at its position. */
  private paint(geometry: THREE.BufferGeometry): void {
    const positions = geometry.getAttribute('position');
    let colors = geometry.getAttribute('color') as THREE.BufferAttribute | undefined;
    if (!colors) {
      colors = new THREE.Float32BufferAttribute(positions.count * 3, 3);
      geometry.setAttribute('color', colors);
    }
    const { initialTemp, ambientTemp } = this.sim.params;
    const cold = Math.min(initialTemp, ambientTemp);
    const hot = Math.max(initialTemp, ambientTemp);
    const offsetY: number = geometry.userData.sampleOffsetY ?? 0;
    const color = new THREE.Color();
    for (let i = 0; i < positions.count; i++) {
      const temperature = temperatureAt(
        this.sim,
        positions.getX(i),
        positions.getY(i) + offsetY,
        positions.getZ(i),
        this.time,
      );
      color.setRGB(...temperatureRGB(temperature, cold, hot), THREE.SRGBColorSpace);
      colors.setXYZ(i, color.r, color.g, color.b);
    }
    colors.needsUpdate = true;
  }

  private listenForClicks(): void {
    const canvas = this.renderer.domElement;
    let pressed: { x: number; y: number } | undefined;
    canvas.addEventListener('pointerdown', (event) => {
      pressed = { x: event.clientX, y: event.clientY };
    });
    canvas.addEventListener('pointerup', (event) => {
      if (!pressed) return;
      const moved = Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y);
      pressed = undefined;
      if (moved <= CLICK_TOLERANCE) this.pick(event);
    });
  }

  /**
   * Picks the point under the pointer: on the cut plane when it is hit,
   * otherwise half-way through the body along the line of sight.
   */
  private pick(event: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const pointer = new THREE.Vector2(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((event.clientY - rect.top) / rect.height) * 2,
    );
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(pointer, this.camera);

    const through = raycaster.intersectObject(this.pickVolume);
    const entry = through[0];
    const exit = through.at(-1);
    if (!entry || !exit) return;
    const onSlice = this.sliceMesh.visible
      ? raycaster.intersectObject(this.sliceMesh)[0]
      : undefined;
    const point = onSlice?.point ?? entry.point.clone().lerp(exit.point, 0.5);

    const { bounds } = this.sim;
    const tidy = (value: number, axis: Axis) =>
      Math.round(Math.min(Math.max(value, bounds[axis][0]), bounds[axis][1]) * 100) / 100;
    this.options.onPick({ x: tidy(point.x, 'x'), y: tidy(point.y, 'y'), z: tidy(point.z, 'z') });
  }

  private frame(now: number): void {
    const elapsed = Math.min((now - this.lastFrame) / 1000, 0.1);
    this.lastFrame = now;
    if (this.puffs.length > 0) this.animateSteam(elapsed);
    this.renderer.render(this.scene, this.camera);
  }

  /** Steam rises from the cup, thinning out as the coffee approaches ambient temperature. */
  private animateSteam(elapsed: number): void {
    const { initialTemp, ambientTemp } = this.sim.params;
    const { height } = CUP_SIZE;
    const core = temperatureAt(this.sim, 0, height / 2, 0, this.time);
    const heat =
      initialTemp > ambientTemp
        ? Math.min(Math.max((core - ambientTemp) / (initialTemp - ambientTemp), 0), 1)
        : 0;

    for (const puff of this.puffs) {
      puff.age = (puff.age + elapsed) % puff.lifetime;
      const progress = puff.age / puff.lifetime;
      const sway = Math.sin(puff.drift + progress * 4) * 0.5 * progress;
      puff.sprite.position.set(
        puff.origin.x + sway,
        height + 0.3 + progress * 5,
        puff.origin.y + sway,
      );
      puff.sprite.scale.setScalar(1.5 + progress * 3);
      // Fade in and out over the puff's life.
      puff.sprite.material.opacity = heat * 0.22 * Math.sin(progress * Math.PI);
    }
  }

  private resize(): void {
    const { clientWidth, clientHeight } = this.options.host;
    if (clientWidth === 0 || clientHeight === 0) return;
    this.camera.aspect = clientWidth / clientHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(clientWidth, clientHeight);
  }
}

/** Triangulated grid of `(rows + 1) × (columns + 1)` vertices placed by `place(u, v)`, u and v in 0..1. */
function buildGrid(
  rows: number,
  columns: number,
  place: (u: number, v: number) => [number, number, number],
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let row = 0; row <= rows; row++)
    for (let column = 0; column <= columns; column++)
      positions.push(...place(row / rows, column / columns));
  for (let row = 0; row < rows; row++)
    for (let column = 0; column < columns; column++) {
      const a = row * (columns + 1) + column;
      const b = a + columns + 1;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  return geometry;
}

function buildSliceGeometry(sim: Simulation, slice: Slice): THREE.BufferGeometry | undefined {
  const section = sim.crossSection(slice.axis, slice.coordinate);
  if (!section) return undefined;
  const [horizontal, vertical] = PLANE_AXES[slice.axis];
  const at = (h: number, v: number): [number, number, number] => {
    const point = { x: 0, y: 0, z: 0 };
    point[slice.axis] = slice.coordinate;
    point[horizontal] = h;
    point[vertical] = v;
    return [point.x, point.y, point.z];
  };

  if (section.kind === 'disc') {
    return buildGrid(16, 64, (ring, angle) => {
      const theta = angle * 2 * Math.PI;
      return at(ring * section.radius * Math.cos(theta), ring * section.radius * Math.sin(theta));
    });
  }
  const [hMin, hMax] = section.horizontal;
  const [vMin, vMax] = section.vertical;
  const cells = (length: number) => Math.max(1, Math.ceil(length / SLICE_RESOLUTION));
  return buildGrid(cells(hMax - hMin), cells(vMax - vMin), (u, v) =>
    at(hMin + u * (hMax - hMin), vMin + v * (vMax - vMin)),
  );
}

function createDotTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#fff';
  context.arc(16, 16, 15, 0, 2 * Math.PI);
  context.fill();
  return new THREE.CanvasTexture(canvas);
}

function createSteamTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d')!;
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgb(255 255 255 / 100%)');
  gradient.addColorStop(1, 'rgb(255 255 255 / 0%)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}
