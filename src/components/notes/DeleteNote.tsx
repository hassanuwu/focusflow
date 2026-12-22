"use client";
import { Trash2 } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { deleteNote } from "@/server/notes";

export function DeleteNote({ id, title, query }: { id: string; title: string; query: string }) {
  const [deleting, startDeleting] = useTransition();
  const remove = () =>
    startDeleting(async () => {
      // On success the server goes back to the list.
      const result = await deleteNote({ id, query });
      if (result && !result.ok) toast.error(result.error);
    });

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon" className="size-10 text-muted-foreground md:size-9" aria-label="Delete note" disabled={deleting}>
          <Trash2 aria-hidden />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this note?</AlertDialogTitle>
          <AlertDialogDescription className="break-words">
            {title ? `“${title}” is deleted for good.` : "The note is deleted for good."} You cannot get it back.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="h-10 md:h-9">Keep it</AlertDialogCancel>
          <AlertDialogAction variant="destructive" className="h-10 md:h-9" onClick={remove}>
            Delete note
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
