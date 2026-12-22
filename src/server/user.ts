import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { nowIn } from "@/lib/days";
import { db } from "./db";

export const SESSION_COOKIE = "focusflow_session";

/** The workspace this browser belongs to, or null. There are no passwords: the cookie is the key. */
export const findUser = cache(async () => {
  const sessionToken = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!sessionToken) return null;
  return db.user.findUnique({ where: { sessionToken } });
});

/** Every page and action in the app starts here. Without a workspace you land on the welcome page. */
export const getUser = cache(async () => {
  const user = await findUser();
  if (!user) redirect("/");
  return user;
});

/** The user plus their own today and current minute, in their time zone. */
export const getToday = cache(async () => {
  const user = await getUser();
  return { user, ...nowIn(user.timezone) };
});
