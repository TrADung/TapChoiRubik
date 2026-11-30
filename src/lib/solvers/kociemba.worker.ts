import Cube from "cubejs";

let initialized = false;

self.onmessage = (e: MessageEvent<{ id: number; facelets: string }>) => {
  const { id, facelets } = e.data;
  try {
    if (!initialized) {
      Cube.initSolver();
      initialized = true;
    }
    const cube = Cube.fromString(facelets);
    const solution = cube.isSolved() ? "" : cube.solve(24).trim();
    self.postMessage({ id, solution });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Không thể giải trạng thái này.";
    self.postMessage({ id, error: message });
  }
};