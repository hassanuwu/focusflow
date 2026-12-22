import { Button } from "@/components/ui/button";

export function SaveRow({ changed, saving, justSaved }: { changed: boolean; saving: boolean; justSaved: boolean }) {
  return (
    <div className="mt-6 flex min-h-10 items-center gap-3">
      <Button type="submit" variant={changed ? "default" : "outline"} className="h-10 px-3 md:h-9" disabled={!changed || saving}>
        {saving ? "Saving" : "Save"}
      </Button>
      <span role="status" className="text-sm text-muted-foreground">
        {justSaved && !changed ? "Saved" : changed && !saving ? "Not saved yet" : ""}
      </span>
    </div>
  );
}
