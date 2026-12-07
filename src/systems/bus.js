import Phaser from 'phaser';

// One shared event bus so scenes and systems can talk without knowing each other.
export const bus = new Phaser.Events.EventEmitter();

// Listen for the lifetime of a scene (auto-removed when the scene shuts down).
export function listen(scene, evt, fn) {
  bus.on(evt, fn, scene);
  scene.events.once('shutdown', () => bus.off(evt, fn, scene));
}
