import { idbGet, idbTransaction } from "./database.js";

export const JOURNAL_KEY = "journal:mio:1";

export function validNotes(notes) {
  return notes && typeof notes === "object" && !Array.isArray(notes)
    && Object.entries(notes).every(([key, choice]) =>
      /^u0(?:[01]\d|20)(?:-b)?$/.test(key) && (choice === 0 || choice === 1));
}

export async function readNotes() {
  const row = await idbGet("units", JOURNAL_KEY);
  return validNotes(row?.notes) ? row.notes : {};
}

export function saveNote(key, choice) {
  return idbTransaction("units", "readwrite", async tx => {
    const row = await tx.get("units", JOURNAL_KEY);
    const notes = { ...row?.notes, [key]: choice };
    if (!validNotes(notes)) throw new Error("无效的手账记录");
    tx.put("units", { id: JOURNAL_KEY, at: new Date().toISOString(), notes });
    return notes;
  });
}
