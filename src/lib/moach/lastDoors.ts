/**
 * The tool last visited behind each door, per rikma, kept in localStorage.
 * Written by the doors row (`MoachDoors`) and read by both it and the rikma's
 * home circles (`RikmaOrbit`), so a door — wherever it is drawn — returns to
 * where the member last was behind it.
 */

const key = (projectId: string) => `moachLastDoors_${projectId}`;

export function readLastDoors(projectId: string): Record<string, string> {
  if (typeof localStorage === 'undefined' || !projectId) return {};
  try {
    const raw = JSON.parse(localStorage.getItem(key(projectId)) || '{}');
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  } catch {
    return {};
  }
}

export function writeLastDoors(projectId: string, value: Record<string, string>): void {
  if (typeof localStorage === 'undefined' || !projectId) return;
  try {
    localStorage.setItem(key(projectId), JSON.stringify(value));
  } catch {
    /* storage full or blocked: the door just opens its first tool */
  }
}
