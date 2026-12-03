import type { Metadata } from "next";
import { AskPanel } from "@/components/AskPanel";
import { PageHeader, Page } from "@/components/ui";
import { SUGGESTED_QUESTIONS } from "@/lib/fixtures";

export const metadata: Metadata = { title: "Ask" };

export default async function Ask({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  return (
    <Page>
      <PageHeader
        title="Ask"
        lead="Ask the club memory: who owns something, what was decided, who our contact is. Every answer links to its sources."
      />
      <AskPanel suggestions={SUGGESTED_QUESTIONS} initialQuestion={q} />
    </Page>
  );
}
