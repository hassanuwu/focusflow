/** The address of the notes page with this note open and this search in place. */
export function notesAddress(noteId: string | null, query: string): string {
  const params = new URLSearchParams();
  if (noteId) params.set("note", noteId);
  if (query) params.set("q", query);
  return params.size > 0 ? `/notes?${params}` : "/notes";
}
