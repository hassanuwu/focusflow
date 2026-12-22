import type { Metadata } from "next";
import { PageHeader } from "@/components/common/PageHeader";

export const metadata: Metadata = { title: "Notes" };

export default function Page() {
  return <PageHeader title="Notes" />;
}
