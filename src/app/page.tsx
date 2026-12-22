import { redirect } from "next/navigation";
import { StartButtons } from "@/components/welcome/StartButtons";
import { findUser } from "@/server/user";

export default async function WelcomePage() {
  if (await findUser()) redirect("/dashboard");
  return (
    <main className="min-h-dvh bg-navy p-8 text-navy-foreground">
      <h1 className="text-5xl">Study smarter. Stay focused. Get things done.</h1>
      <StartButtons />
    </main>
  );
}
