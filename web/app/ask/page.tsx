import type { Metadata } from "next";
import { AskPanel } from "@/components/AskPanel";
import { PageHeader } from "@/components/ui";
import { SUGGESTED_QUESTIONS } from "@/lib/fixtures";

export const metadata: Metadata = { title: "Ask" };

export default function Ask() {
  return (
    <>
      <PageHeader
        title="Ask"
        lead="Ask the club memory: who owns something, what was decided, who our contact is. Every answer links to its sources."
      />
      <AskPanel suggestions={SUGGESTED_QUESTIONS} />
    </>
  );
}
