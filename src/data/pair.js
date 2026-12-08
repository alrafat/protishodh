// Tiny helpers for bilingual text. Every player-facing string is a pair: L('বাংলা', 'English').
// ME as a dialog speaker means "the player" (their own name + face).
export const L = (bn, en) => ({ bn, en });
export const ME = '@me';
