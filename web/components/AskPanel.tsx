"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { ArrowUp, BookOpen, CalendarDays, FileText, Hash, Loader2, Mail, Sparkles } from "lucide-react";
import { askQuestion, type AskState } from "@/app/actions";
import type { Answer, Source } from "@/lib/types";
import { Card, SampleBadge, cx } from "./ui";

const SOURCE_ICON: Record<Source["source"], typeof Mail> = {
  notion: BookOpen,
  gmail: Mail,
  calendar: CalendarDays,
  discord: Hash,
  drive: FileText,
};

function AnswerCard({ answer, sample }: { answer: Answer; sample: boolean }) {
  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <p className="max-w-[85%] rounded-2xl rounded-br-md bg-accent px-4 py-2.5 text-on-accent">
          {answer.question}
        </p>
      </div>
      <Card className="px-4 py-3.5">
        <div className="mb-2 flex items-center gap-2 text-[12.5px] font-medium text-muted">
          <Sparkles size={13} className="text-accent" /> Chief of Staff
          {sample && <SampleBadge />}
        </div>
        <p className="whitespace-pre-wrap">{answer.answer}</p>
        {answer.sources.length > 0 && (
          <div className="mt-3 border-t border-line pt-3">
            <div className="mb-2 text-[11.5px] font-semibold uppercase tracking-wide text-faint">Sources</div>
            <ol className="grid gap-2 sm:grid-cols-2">
              {answer.sources.map((s, i) => {
                const Icon = SOURCE_ICON[s.source];
                const inner = (
                  <>
                    <span className="flex items-center gap-1.5 text-[13px] font-medium">
                      <Icon size={13} className="shrink-0 text-faint" />
                      <span className="truncate">{s.title}</span>
                    </span>
                    {s.snippet && <span className="mt-0.5 line-clamp-2 text-[12.5px] text-muted">{s.snippet}</span>}
                  </>
                );
                const cls = "block rounded-lg border border-line bg-subtle px-3 py-2";
                return (
                  <li key={i}>
                    {s.url ? (
                      <a href={s.url} target="_blank" rel="noreferrer" className={cx(cls, "hover:border-line-strong")}>
                        {inner}
                      </a>
                    ) : (
                      <div className={cls}>{inner}</div>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </Card>
    </div>
  );
}

export function AskPanel({ suggestions, initialQuestion }: { suggestions: string[]; initialQuestion?: string }) {
  const [state, formAction, pending] = useActionState<AskState, FormData>(askQuestion, {
    answer: null,
    sample: false,
    error: null,
  });
  const [history, setHistory] = useState<{ answer: Answer; sample: boolean }[]>([]);
  const [value, setValue] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state.answer) {
      setHistory((h) => [...h, { answer: state.answer!, sample: state.sample }]);
      setValue("");
    }
  }, [state]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [history.length, pending]);

  useEffect(() => {
    if (initialQuestion) askSuggested(initialQuestion);
  }, [initialQuestion]); // eslint-disable-line react-hooks/exhaustive-deps

  function askSuggested(q: string) {
    setValue(q);
    // Submit after React has put the suggestion into the textarea.
    setTimeout(() => formRef.current?.requestSubmit());
  }

  return (
    <div className="max-w-3xl">
      {history.length === 0 && !pending && (
        <div className="mb-6">
          <p className="mb-3 text-[13px] text-muted">Try one of these:</p>
          <div className="flex flex-wrap gap-2">
            {suggestions.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => askSuggested(q)}
                className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-[13px] shadow-card hover:border-accent hover:text-accent-text"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-6">
        {history.map((h, i) => (
          <AnswerCard key={i} answer={h.answer} sample={h.sample} />
        ))}
        {pending && (
          <div className="flex items-center gap-2 text-muted">
            <Loader2 size={15} className="animate-spin" /> Searching the club memory…
          </div>
        )}
        {state.error && <p className="text-bad">{state.error}</p>}
        <div ref={endRef} />
      </div>

      <form
        ref={formRef}
        action={formAction}
        className="sticky bottom-20 mt-6 md:bottom-6"
      >
        <div className="flex items-end gap-2 rounded-2xl border border-line-strong bg-surface p-2 shadow-pop focus-within:border-accent">
          <textarea
            name="question"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                if (value.trim()) formRef.current?.requestSubmit();
              }
            }}
            rows={1}
            placeholder="Ask who owns something, what was decided, or who our contact is…"
            aria-label="Your question"
            className="max-h-40 min-h-[40px] flex-1 resize-none bg-transparent px-2.5 py-2 outline-none placeholder:text-faint"
          />
          <button
            type="submit"
            disabled={pending || !value.trim()}
            aria-label="Ask"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent text-on-accent hover:bg-accent-hover disabled:opacity-40"
          >
            <ArrowUp size={17} />
          </button>
        </div>
      </form>
    </div>
  );
}
