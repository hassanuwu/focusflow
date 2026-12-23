"use client";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

// These two buttons do not merge their classes, so the pill has to insist.
const PILL = "h-11! rounded-full! px-5! text-base! font-normal!";

/** A delete button that first says what will be lost. */
export function ConfirmDelete({
  label, title, text, disabled, onConfirm,
}: {
  label: string;
  title: string;
  text: string;
  disabled: boolean;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="ghost" className="-ml-4 h-11 rounded-full px-4 text-base font-normal text-destructive hover:text-destructive" disabled={disabled}>
          {label}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="glass! rounded-3xl p-6 data-[size=default]:sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-2xl font-light tracking-[-0.02em] break-words">{title}</AlertDialogTitle>
          <AlertDialogDescription className="text-base">{text}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="border-0 bg-transparent">
          <AlertDialogCancel variant="ghost" className={PILL}>Keep it</AlertDialogCancel>
          <AlertDialogAction variant="destructive" className={PILL} onClick={onConfirm}>
            {label}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
