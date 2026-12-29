"use client";

import { useState } from "react";
import { primaryButton } from "@/components/button";
import { InlineCode } from "@/components/inline-code";
import type { Task, TaskOf } from "@/lib/content/schema";
import { finishTask, setChecked } from "@/lib/progress/progress";
import { updateProgress } from "@/lib/progress/store";
import { useProgress } from "@/lib/progress/use-progress";
import { checkFillIn, checkMatch, checkOrder, mixUp } from "@/lib/task";
import { Section } from "./section";

export function HandsOn({ lessonId, task }: { lessonId: string; task: Task }) {
  const done = Boolean(useProgress().lessons[lessonId]?.taskDoneAt);
  const finish = () => updateProgress((progress) => finishTask(progress, lessonId, new Date().toISOString()));

  return (
    <Section id="hands-on" title="Hands-on" doneText={done && "Done"}>
      <h3 className="mt-5 text-lg font-semibold">{task.title}</h3>
      <p className="mt-1 max-w-2xl text-muted">{task.instructions}</p>
      <div className="mt-6">
        {task.type === "match" && <MatchTask task={task} onDone={finish} />}
        {task.type === "order" && <OrderTask task={task} onDone={finish} />}
        {task.type === "fill-in" && <FillInTask task={task} onDone={finish} />}
        {task.type === "checklist" && <ChecklistTask task={task} lessonId={lessonId} onDone={finish} />}
      </div>
    </Section>
  );
}

/** Keeps the ids that were wrong at the last check. Null means "not checked since the last change". */
function useCheck(check: () => string[], onDone: () => void) {
  const [wrong, setWrong] = useState<string[] | null>(null);
  return {
    wrong,
    reset: () => setWrong(null),
    run: () => {
      const found = check();
      setWrong(found);
      if (found.length === 0) onDone();
    },
  };
}

function CheckBar({ wrong, onCheck }: { wrong: string[] | null; onCheck?: () => void }) {
  return (
    <div className="mt-6 flex flex-wrap items-center gap-4">
      <button type={onCheck ? "button" : "submit"} onClick={onCheck} className={primaryButton}>
        Check
      </button>
      <p role="status" className={wrong?.length ? "text-wrong" : "font-semibold text-right-answer"}>
        {wrong && (wrong.length ? `${wrong.length} to fix. They're marked above.` : "All correct.")}
      </p>
    </div>
  );
}

const fieldClass = "min-h-11 w-full rounded-md border bg-surface px-3";

function MatchTask({ task, onDone }: { task: TaskOf<"match">; onDone: () => void }) {
  const [picks, setPicks] = useState<Record<string, string>>({});
  const { wrong, reset, run } = useCheck(() => checkMatch(task, picks), onDone);
  const choices = mixUp(task.pairs.map((pair) => pair.right));

  return (
    <>
      <ul className="space-y-5">
        {task.pairs.map((pair) => {
          const isWrong = wrong?.includes(pair.id) ?? false;
          return (
            <li key={pair.id} className="grid gap-2 sm:grid-cols-2 sm:items-center sm:gap-6">
              <label htmlFor={`match-${pair.id}`}>{pair.left}</label>
              <div>
                <select
                  id={`match-${pair.id}`}
                  value={picks[pair.id] ?? ""}
                  aria-invalid={isWrong}
                  onChange={(event) => {
                    setPicks({ ...picks, [pair.id]: event.target.value });
                    reset();
                  }}
                  className={`${fieldClass} ${isWrong ? "border-wrong" : "border-control"}`}
                >
                  <option value="">Choose one</option>
                  {choices.map((choice) => (
                    <option key={choice}>{choice}</option>
                  ))}
                </select>
                {isWrong && <p className="mt-1 text-sm text-wrong">Not this one</p>}
              </div>
            </li>
          );
        })}
      </ul>
      <CheckBar wrong={wrong} onCheck={run} />
    </>
  );
}

function OrderTask({ task, onDone }: { task: TaskOf<"order">; onDone: () => void }) {
  const [order, setOrder] = useState(() => mixUp(task.steps.map((step) => step.id)));
  const [moved, setMoved] = useState("");
  const { wrong, reset, run } = useCheck(() => checkOrder(task, order), onDone);
  const textOf = (id: string) => task.steps.find((step) => step.id === id)?.text ?? "";

  function move(from: number, to: number) {
    const next = [...order];
    const [id] = next.splice(from, 1);
    if (!id) return;
    next.splice(to, 0, id);
    setOrder(next);
    setMoved(`Moved to position ${to + 1} of ${order.length}: ${textOf(id)}`);
    reset();
  }

  return (
    <>
      <ol className="space-y-2.5">
        {order.map((id, index) => {
          const isWrong = wrong?.includes(id) ?? false;
          return (
            <li
              key={id}
              className={`flex items-center gap-3 rounded-md border bg-surface py-2 pl-4 pr-2 ${isWrong ? "border-wrong" : "border-line"}`}
            >
              <span className="w-5 shrink-0 text-muted tabular-nums">{index + 1}.</span>
              <span className="flex-1">
                {textOf(id)}
                {isWrong && <span className="block text-sm text-wrong">Wrong spot</span>}
              </span>
              <MoveButton label={`Move up: ${textOf(id)}`} up disabled={index === 0} onClick={() => move(index, index - 1)} />
              <MoveButton label={`Move down: ${textOf(id)}`} disabled={index === order.length - 1} onClick={() => move(index, index + 1)} />
            </li>
          );
        })}
      </ol>
      <p aria-live="polite" className="sr-only">
        {moved}
      </p>
      <CheckBar wrong={wrong} onCheck={run} />
    </>
  );
}

function MoveButton({ label, up, disabled, onClick }: { label: string; up?: boolean; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      // aria-disabled keeps keyboard focus here when a step reaches the top or bottom.
      aria-disabled={disabled}
      onClick={() => !disabled && onClick()}
      className="grid size-11 shrink-0 place-items-center rounded-md text-muted hover:text-ink aria-disabled:cursor-not-allowed aria-disabled:opacity-30"
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={up ? "m6 15 6-6 6 6" : "m6 9 6 6 6-6"} />
      </svg>
    </button>
  );
}

function FillInTask({ task, onDone }: { task: TaskOf<"fill-in">; onDone: () => void }) {
  const [typed, setTyped] = useState<Record<string, string>>({});
  const { wrong, reset, run } = useCheck(() => checkFillIn(task, typed), onDone);

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        run();
      }}
    >
      <ul className="space-y-5">
        {task.questions.map((question) => {
          const isWrong = wrong?.includes(question.id) ?? false;
          return (
            <li key={question.id} className="max-w-md">
              <label htmlFor={`fill-${question.id}`}>{question.prompt}</label>
              <input
                id={`fill-${question.id}`}
                value={typed[question.id] ?? ""}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                aria-invalid={isWrong}
                aria-describedby={isWrong ? `hint-${question.id}` : undefined}
                onChange={(event) => {
                  setTyped({ ...typed, [question.id]: event.target.value });
                  reset();
                }}
                className={`${fieldClass} mt-2 ${isWrong ? "border-wrong" : "border-control"}`}
              />
              {isWrong && (
                <p id={`hint-${question.id}`} className="mt-1 text-sm text-wrong">
                  Hint: {question.hint}
                </p>
              )}
            </li>
          );
        })}
      </ul>
      <CheckBar wrong={wrong} />
    </form>
  );
}

function ChecklistTask({ task, lessonId, onDone }: { task: TaskOf<"checklist">; lessonId: string; onDone: () => void }) {
  const checked = useProgress().lessons[lessonId]?.checked ?? [];

  function toggle(id: string) {
    const next = checked.includes(id) ? checked.filter((item) => item !== id) : [...checked, id];
    updateProgress((progress) => setChecked(progress, lessonId, next));
    if (task.items.every((item) => next.includes(item.id))) onDone();
  }

  return (
    <ul className="space-y-2.5">
      {task.items.map((item) => (
        <li key={item.id}>
          <label className="flex cursor-pointer gap-3 rounded-md border border-line bg-surface px-4 py-3 hover:border-control">
            <input
              type="checkbox"
              checked={checked.includes(item.id)}
              onChange={() => toggle(item.id)}
              className="mt-0.5 size-5 shrink-0 accent-accent"
            />
            <span>
              <InlineCode text={item.text} />
            </span>
          </label>
        </li>
      ))}
    </ul>
  );
}
