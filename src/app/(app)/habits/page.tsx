import type { Metadata } from "next";
import { PageHeader } from "@/components/common/PageHeader";

export const metadata: Metadata = { title: "Habits" };

export default function Page() {
  return <PageHeader title="Habits" />;
}
