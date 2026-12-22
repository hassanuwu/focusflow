import { MobileNav } from "@/components/shell/MobileNav";
import { QuickCapture } from "@/components/shell/QuickCapture";
import { Sidebar } from "@/components/shell/Sidebar";
import { db } from "@/server/db";
import { getToday } from "@/server/user";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, day } = await getToday();
  const subjects = await db.subject.findMany({
    where: { userId: user.id },
    select: { id: true, name: true, color: true },
    orderBy: { name: "asc" },
  });
  return (
    <div className="flex">
      <a href="#content" className="sr-only z-50 rounded-lg bg-card px-4 py-2 focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip to content
      </a>
      <Sidebar />
      <main id="content" className="min-h-dvh min-w-0 flex-1 px-4 pt-6 pb-40 md:px-10 md:pt-9 md:pb-16">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
      <MobileNav />
      <QuickCapture today={day} subjects={subjects} />
    </div>
  );
}
