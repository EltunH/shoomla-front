// Gate BG5 shared helpers: the BG2 app helpers (sign-in with request / answer / console logs, client-side `go`,
// toasts, farm switcher, boxes, overflow) and the prototype opener with the owner's data (`SHOOMLA_OWNER_DATA`).
// Write a run's output outside the repo while it runs (a repo file change reloads the dev server page and resets the
// mock; such a run prints «RELOAD (run void)»), then copy it into `out/`.
export * from '../bg2/lib.mjs';
export { openProto, PROTO_URL } from '../../proto.mjs';
// Prototype nav (phone below 820 opens the menu first) and farm switcher: `protoNav(page, width, 'Materiallar & Anbar')`.
export { protoFarm, protoNav } from '../../a3-pl/gate/h.mjs';
