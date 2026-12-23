"use client";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const pill = "h-11 rounded-full! px-5 transition-transform duration-200 hover:scale-[1.03] active:scale-[0.97]";

/** One sheet of glass that says what is lost. The child is what opens it. */
export function ConfirmSheet({ title, text, cancel, action, destructive, onConfirm, children }: {
  title: string;
  text: string;
  cancel: string;
  action: string;
  destructive: boolean;
  onConfirm: () => void;
  children: React.ReactElement;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
      <AlertDialogContent className="glass! gap-0 rounded-[1.75rem] p-7 data-[size=default]:max-w-[calc(100%-2rem)] data-[size=default]:sm:max-w-md md:p-9">
        <AlertDialogTitle className="text-3xl leading-tight font-extralight tracking-[-0.03em] text-balance">{title}</AlertDialogTitle>
        <AlertDialogDescription className="mt-4 text-base break-words">{text}</AlertDialogDescription>
        <div className="mt-8 flex flex-wrap gap-2">
          <AlertDialogAction variant={destructive ? "destructive" : "default"} className={pill} onClick={onConfirm}>
            {action}
          </AlertDialogAction>
          <AlertDialogCancel variant="ghost" className={pill}>
            {cancel}
          </AlertDialogCancel>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
