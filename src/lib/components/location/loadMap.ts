/**
 * The map library, ready to draw. Since version 6 its worker is a file of its own that a bundler
 * cannot find by itself: without this the built site shows an empty map, while tests, types and
 * the build all pass. So a component takes the library from here, never from 'maplibre-gl'.
 */
export async function loadMap() {
  const [maplibregl, { default: workerUrl }] = await Promise.all([
    import('maplibre-gl'),
    import('maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url')
  ]);
  maplibregl.setWorkerUrl(workerUrl);
  return maplibregl;
}
