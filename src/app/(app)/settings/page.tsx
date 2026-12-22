import type { Metadata } from "next";
import { cookies } from "next/headers";
import { PageHeader } from "@/components/common/PageHeader";
import { ProfileForm } from "@/components/settings/ProfileForm";
import { ResetButtons } from "@/components/settings/ResetButtons";
import { SettingsSection } from "@/components/settings/SettingsSection";
import { StudyDayForm } from "@/components/settings/StudyDayForm";
import { ThemeChoice } from "@/components/settings/ThemeChoice";
import { TimerForm } from "@/components/settings/TimerForm";
import { Button } from "@/components/ui/button";
import { toTimeInput } from "@/lib/days";
import { endTimeInput, themeFields } from "@/lib/settings-fields";
import { db } from "@/server/db";
import { getUser } from "@/server/user";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await getUser();
  const mine = { where: { userId: user.id } };
  const [store, subjects, classes, tasks, studyBlocks, sessions, exams, habits, notes] = await Promise.all([
    cookies(), db.subject.count(mine), db.classSlot.count(mine), db.task.count(mine), db.studyBlock.count(mine),
    db.focusSession.count(mine), db.exam.count(mine), db.habit.count(mine), db.note.count(mine),
  ]);
  const theme = themeFields.safeParse({ theme: store.get("theme")?.value }).data?.theme ?? "system";
  // Some browsers and servers leave UTC out of the list, and a saved zone can have an older name.
  const timezones = [...new Set([...Intl.supportedValuesOf("timeZone"), "UTC", user.timezone])].sort();

  return (
    <div className="max-w-3xl">
      <PageHeader title="Settings" />
      <div className="divide-y border-y">
        <SettingsSection title="Profile">
          <ProfileForm saved={{ name: user.name, timezone: user.timezone }} timezones={timezones} />
        </SettingsSection>
        <SettingsSection title="Appearance" text="Saved in this browser, as soon as you pick one.">
          <ThemeChoice theme={theme} />
        </SettingsSection>
        <SettingsSection title="Study day" text="The hours your study plan may use.">
          <StudyDayForm
            saved={{
              dayStartMinute: toTimeInput(user.dayStartMinute),
              dayEndMinute: endTimeInput(user.dayEndMinute),
              dailyGoalMinutes: String(user.dailyGoalMinutes),
            }}
          />
        </SettingsSection>
        <SettingsSection title="Focus timer" text="New sessions use these lengths.">
          <TimerForm
            saved={{
              focusMinutes: String(user.focusMinutes),
              breakMinutes: String(user.breakMinutes),
              longBreakMinutes: String(user.longBreakMinutes),
              longBreakEvery: String(user.longBreakEvery),
            }}
          />
        </SettingsSection>
        <SettingsSection
          title="Your data"
          text="This workspace has no password. A cookie in this browser is the only key: if you clear your cookies, you cannot open it again."
        >
          <div className="divide-y">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 pb-5">
              <p className="min-w-0 flex-1 basis-56 text-sm text-muted-foreground">A copy of everything here as one JSON file.</p>
              <Button asChild variant="outline" className="h-10 px-3 md:h-9">
                <a href="/settings/export" download>
                  Download my data
                </a>
              </Button>
            </div>
            <ResetButtons counts={{ subjects, classes, tasks, studyBlocks, sessions, exams, habits, notes }} />
          </div>
        </SettingsSection>
      </div>
    </div>
  );
}
