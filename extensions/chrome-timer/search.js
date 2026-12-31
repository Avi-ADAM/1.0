// Searching the missions list by mission or rikma name. Pure.

// Letters as they are compared: no case, no accents, no Hebrew points or Arabic
// vowel marks. Only those ranges: in Hindi the vowel signs are part of the word.
const MARKS = /[\u0300-\u036f\u0591-\u05c7\u064b-\u065f]/g;
export const fold = (s) => String(s ?? '').normalize('NFKD').replace(MARKS, '').toLowerCase();

/** The missions whose mission or rikma name holds every word typed, in the order they came. */
export function searchMissions(missions, query) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return missions;
  return missions.filter((m) => {
    const text = `${fold(m.missionName)} ${fold(m.projectName)}`;
    return words.every((w) => text.includes(w));
  });
}
