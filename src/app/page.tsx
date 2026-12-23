import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StartButtons } from "@/components/welcome/StartButtons";
import { findUser } from "@/server/user";

export const metadata: Metadata = { title: { absolute: "FocusFlow: study smarter, stay focused, get things done" } };

export default async function WelcomePage() {
  if (await findUser()) redirect("/dashboard");
  return (
    <main className="flex min-h-svh flex-col items-center px-6 py-8 text-center">
      <p className="font-medium">FocusFlow</p>
      <div className="my-auto flex flex-col items-center pt-8 pb-[20svh]">
        <h1 className="text-[clamp(2.75rem,8.5vw,6.5rem)] leading-[1.02] font-extralight tracking-[-0.045em]">
          Study smarter.
          <br />
          Stay focused.
          <br />
          Get things done.
        </h1>
        <p className="mt-8 max-w-[34ch] text-lg text-muted-foreground">Start studying and it starts to rain. The glass clears as you go.</p>
        <div className="mt-9">
          <StartButtons />
        </div>
        <p className="mt-6 text-sm text-muted-foreground">No account needed. Your workspace stays with this browser.</p>
      </div>
    </main>
  );
}
