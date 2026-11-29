import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import cupModelUrl from '../assets/models/cup.glb?url';
import { BAR_SIZE } from '../sim/bar';
import { CUP_SIZE } from '../sim/cylinder';
import { html } from '../utils/dom';

/** 3D view of the simulated body, with a marker for the point being inspected. */
export class Canvas {
  readonly el = html('<div class="ui-canvas-container"></div>');

  private readonly renderer = new THREE.WebGLRenderer({ antialias: true });
  private readonly camera = new THREE.PerspectiveCamera(50, 1, 1, 5000);
  private readonly scene = new THREE.Scene();
  private readonly controls = new OrbitControls(this.camera, this.renderer.domElement);
  private readonly resizeObserver = new ResizeObserver(() => this.resize());
  private marker?: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  private destroyed = false;

  constructor(model: 'bar' | 'cup') {
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.el.append(this.renderer.domElement);

    if (model === 'bar') this.addBar();
    else this.addCup();

    // Light intensities are the original ones scaled by π, since three.js
    // switched to physical light units.
    const fill = new THREE.DirectionalLight(0xffffff, 0.3 * Math.PI);
    fill.position.set(50, -100, 150);
    const key = new THREE.DirectionalLight(0xffffff, 0.8 * Math.PI);
    key.position.set(-200, 200, -100);
    this.scene.add(fill, key, new THREE.AmbientLight(0x2e2e2e, Math.PI));

    this.controls.addEventListener('change', () => this.render());
    this.controls.update();
    this.resizeObserver.observe(this.el);
  }

  /** Shows the inspected point as a small sphere in the given CSS colour. */
  setPoint(x: number, y: number, z: number, color: string): void {
    if (!this.marker) {
      this.marker = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 24, 16),
        new THREE.MeshBasicMaterial(),
      );
      this.scene.add(this.marker);
    }
    this.marker.position.set(x, y, z);
    this.marker.material.color.set(color);
    this.render();
  }

  destroy(): void {
    this.destroyed = true;
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.scene.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
        object.material.dispose();
      }
    });
    this.renderer.dispose();
  }

  private addBar(): void {
    const { x, y, z } = BAR_SIZE;
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(x, y, z),
      new THREE.MeshNormalMaterial({ wireframe: true }),
    );
    // One corner on the origin, so scene coordinates match the simulation's.
    bar.position.set(x / 2, y / 2, z / 2);
    this.scene.add(bar);

    this.camera.position.set(20, 10, 20);
    this.controls.target.copy(bar.position);
  }

  private addCup(): void {
    // The model is pre-scaled to the simulated cylinder: base centred on the
    // origin, CUP_SIZE.height tall.
    new GLTFLoader().load(cupModelUrl, (gltf) => {
      if (this.destroyed) return;
      const material = new THREE.MeshPhongMaterial({ color: 0x9895bf, wireframe: true });
      gltf.scene.traverse((object) => {
        if (object instanceof THREE.Mesh) object.material = material;
      });
      this.scene.add(gltf.scene);
      this.render();
    });

    // The handle points along +z; look from the side so it shows in profile.
    this.camera.position.set(-36, CUP_SIZE.height / 2 + 10, 12);
    this.controls.target.set(0, CUP_SIZE.height / 2, 0);
  }

  private resize(): void {
    const { clientWidth, clientHeight } = this.el;
    if (clientWidth === 0 || clientHeight === 0) return;
    this.camera.aspect = clientWidth / clientHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(clientWidth, clientHeight);
    this.render();
  }

  private render(): void {
    this.renderer.render(this.scene, this.camera);
  }
}
