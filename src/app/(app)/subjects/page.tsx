import type { Metadata } from "next";
import { PageHeader } from "@/components/common/PageHeader";

export const metadata: Metadata = { title: "Subjects" };

export default function Page() {
  return <PageHeader title="Subjects" />;
}
