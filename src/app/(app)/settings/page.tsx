import type { Metadata } from "next";
import { ProfileLines } from "@/components/settings/ProfileLines";
import { ResetButtons } from "@/components/settings/ResetButtons";
import { outOfFrost, plainWord } from "@/components/settings/looks";
import { SoundLines } from "@/components/settings/SoundLines";
import { StudyDayLines } from "@/components/settings/StudyDayLines";
import { TimerLines } from "@/components/settings/TimerLines";
import { toTimeInput } from "@/lib/days";
import { endTimeInput } from "@/lib/settings-fields";
import { db } from "@/server/db";
import { getUser } from "@/server/user";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await getUser();
  const mine = { where: { userId: user.id } };
  const [subjects, classes, tasks, studyBlocks, sessions, exams, habits, notes] = await Promise.all([
    db.subject.count(mine), db.classSlot.count(mine), db.task.count(mine), db.studyBlock.count(mine),
    db.focusSession.count(mine), db.exam.count(mine), db.habit.count(mine), db.note.count(mine),
  ]);
  // Some browsers and servers leave UTC out of the list, and a saved zone can have an older name.
  const timezones = [...new Set([...Intl.supportedValuesOf("timeZone"), "UTC", user.timezone])].sort();

  return (
    <div className="mx-auto max-w-[38rem] space-y-10 md:space-y-14">
      <h1 className="sr-only">Settings</h1>
      <ProfileLines saved={{ name: user.name, timezone: user.timezone }} timezones={timezones} />
      <StudyDayLines
        saved={{
          dayStartMinute: toTimeInput(user.dayStartMinute),
          dayEndMinute: endTimeInput(user.dayEndMinute),
          dailyGoalMinutes: String(user.dailyGoalMinutes),
        }}
      />
      <TimerLines
        saved={{
          focusMinutes: String(user.focusMinutes),
          breakMinutes: String(user.breakMinutes),
          longBreakMinutes: String(user.longBreakMinutes),
          longBreakEvery: String(user.longBreakEvery),
        }}
      />
      <SoundLines />
      <section aria-label="Your data" className={`${outOfFrost} delay-500`}>
        <p className="mb-4 max-w-[46ch] text-pretty text-muted-foreground">
          There is no password. A cookie in this browser is the only key to your work. If you clear your cookies, you cannot open it again.
        </p>
        <a href="/settings/export" download className={plainWord}>
          Download my data
        </a>
        <ResetButtons counts={{ subjects, classes, tasks, studyBlocks, sessions, exams, habits, notes }} />
      </section>
    </div>
  );
}
