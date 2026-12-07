// Shared input state. The on-screen joystick (HUD scene) writes into `pad`;
// the Town scene reads it together with the keyboard.
export const pad = { x: 0, y: 0 };

export function wantsTouchUI(game) {
  const forced = new URLSearchParams(location.search).has('touch');
  return forced || game.device.input.touch;
}
