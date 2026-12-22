import { useLayoutEffect, useState } from "react";

/** Open state for a dialog. Next.js keeps hidden pages alive, so leaving the page closes it. */
export function useDialogOpen() {
  const [open, setOpen] = useState(false);
  useLayoutEffect(() => () => setOpen(false), []);
  return [open, setOpen] as const;
}
