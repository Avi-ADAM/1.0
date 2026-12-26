/**
 * `three` ships no types and `@types/three` is not installed, so the props of
 * threlte's <OrbitControls>, which extend this class, resolve to nothing.
 * Delete this file when `@types/three` is added.
 */
declare module 'three/examples/jsm/controls/OrbitControls.js' {
  export class OrbitControls {
    constructor(object: unknown, domElement?: HTMLElement | null);
    enabled: boolean;
    enableZoom: boolean;
    enablePan: boolean;
    enableRotate: boolean;
    enableDamping: boolean;
    autoRotate: boolean;
    autoRotateSpeed: number;
    update(deltaTime?: number): boolean;
    dispose(): void;
  }
}
