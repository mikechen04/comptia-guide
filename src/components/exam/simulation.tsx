"use client";

import { useEffect, useRef, useState } from "react";
import { InlineCode } from "@/components/inline-code";
import type { ExamQuestionOf } from "@/lib/content/schema";
import { fieldsAnswer, fieldsOf, pickedFields, runCommand } from "@/lib/exam";

type Simulation = ExamQuestionOf<"simulation">;
type Screen = Simulation["screens"][number];
type Field = NonNullable<Simulation["fields"]>[number];
type Line = { typed: string; output: string };

/** The screens to look through, and the settings to choose on them. */
export function SimulationInput({
  question,
  answer,
  onAnswer,
}: {
  question: Simulation;
  answer: string | undefined;
  onAnswer: (answer: string) => void;
}) {
  const picks = pickedFields(answer);
  const total = fieldsOf(question).length;
  const done = Object.keys(picks).length;
  const fields = (list: Field[]) => (
    <Fields
      fields={list}
      picks={picks}
      onPick={(id, option) => onAnswer(fieldsAnswer(question, { ...picks, [id]: option }))}
    />
  );

  return (
    <div className="max-w-3xl">
      <Screens screens={question.screens} picks={picks} renderFields={fields} />
      {question.fields && <div className="mt-6">{fields(question.fields)}</div>}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6">
        <p role="status" className="text-muted tabular-nums">
          {done} of {total} settings chosen
        </p>
        <button
          type="button"
          disabled={done === 0}
          onClick={() => onAnswer("")}
          className="min-h-11 text-accent underline underline-offset-4 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Reset this question
        </button>
      </div>
    </div>
  );
}

function Screens({
  screens,
  picks,
  renderFields,
}: {
  screens: Screen[];
  picks?: Record<string, string>;
  /** Left out in the review, which lists the settings on its own. */
  renderFields?: (fields: Field[]) => React.ReactNode;
}) {
  const shown = renderFields ? screens : screens.filter((screen) => screen.text || screen.table || screen.output || screen.terminal);
  const [openId, setOpenId] = useState(shown[0]?.id);
  // Kept here, so that what was typed is still there after a look at another screen.
  const [lines, setLines] = useState<Record<string, Line[]>>({});
  const screen = shown.find(({ id }) => id === openId);
  if (!screen) return null;

  return (
    <div className="rounded-lg border border-line">
      <div role="group" aria-label="Screens" className="flex flex-wrap gap-2 border-b border-line p-3">
        {shown.map(({ id, name, fields }) => {
          const left = picks && fields ? fields.filter((field) => !picks[field.id]).length : 0;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={id === openId}
              onClick={() => setOpenId(id)}
              className={`min-h-11 rounded-md border px-3.5 text-left ${
                id === openId ? "border-accent bg-surface font-semibold" : "border-line text-muted hover:border-control"
              }`}
            >
              {name}
              {left > 0 && <span className="font-normal text-muted"> ({left} to set)</span>}
            </button>
          );
        })}
      </div>
      <div className="space-y-5 p-4 sm:p-5">
        {screen.text && (
          <p>
            <InlineCode text={screen.text} />
          </p>
        )}
        {screen.table && <ScreenTable name={screen.name} {...screen.table} />}
        {screen.output && <Output label={screen.name}>{screen.output}</Output>}
        {screen.terminal && (
          <Terminal
            key={screen.id}
            {...screen.terminal}
            lines={lines[screen.id] ?? []}
            onLines={(next) => setLines({ ...lines, [screen.id]: next })}
          />
        )}
        {screen.fields && renderFields?.(screen.fields)}
      </div>
    </div>
  );
}

function Fields({ fields, picks, onPick }: { fields: Field[]; picks: Record<string, string>; onPick: (id: string, option: string) => void }) {
  return (
    <ul className="space-y-4">
      {fields.map((field) => (
        <li key={field.id} className="grid gap-1.5 sm:grid-cols-2 sm:items-center sm:gap-6">
          <label htmlFor={`field-${field.id}`}>
            <InlineCode text={field.label} />
          </label>
          <select
            id={`field-${field.id}`}
            value={picks[field.id] ?? ""}
            onChange={(event) => onPick(field.id, event.target.value)}
            className="min-h-11 w-full min-w-0 rounded-md border border-control bg-page px-3"
          >
            <option value="">Choose one</option>
            {field.options.map((option) => (
              <option key={option.id} value={option.id}>
                {option.text}
              </option>
            ))}
          </select>
        </li>
      ))}
    </ul>
  );
}

function ScreenTable({ name, columns, rows }: { name: string; columns: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={name}>
      <table className="w-full border-collapse text-left">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col" className="border-b border-control py-2 pr-4 align-bottom font-semibold">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              {row.map((cell, column) => (
                <td key={column} className="border-b border-line py-2 pr-4 align-top">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const screenText = "overflow-auto rounded-md border border-line bg-surface p-4 font-mono text-sm leading-relaxed";

function Output({ label, children }: { label: string; children: string }) {
  return (
    <pre tabIndex={0} role="region" aria-label={label} className={screenText}>
      {children}
    </pre>
  );
}

/** A make-believe command line. It only knows the commands in the content file. */
function Terminal({
  prompt,
  commands,
  lines,
  onLines,
}: NonNullable<Screen["terminal"]> & { lines: Line[]; onLines: (lines: Line[]) => void }) {
  const [typed, setTyped] = useState("");
  /** How many commands back the up arrow has gone. */
  const [back, setBack] = useState(0);
  const log = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [lines]);

  function run(event: React.FormEvent) {
    event.preventDefault();
    const command = typed.trim();
    setTyped("");
    setBack(0);
    if (!command) return;
    if (/^(cls|clear)$/i.test(command)) return onLines([]);
    const output = /^help$/i.test(command)
      ? `These work here:\n${commands.map(({ run }) => `  ${run[0]}`).join("\n")}\n  clear`
      : (runCommand(commands, command) ?? "That command doesn't do anything here. Type help to see the ones that work.");
    onLines([...lines, { typed: command, output }]);
  }

  function recall(event: React.KeyboardEvent) {
    const step = event.key === "ArrowUp" ? 1 : event.key === "ArrowDown" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = Math.min(Math.max(0, back + step), lines.length);
    setBack(next);
    setTyped(next === 0 ? "" : (lines[lines.length - next]?.typed ?? ""));
  }

  return (
    <div>
      <div ref={log} role="log" aria-label="Command line output" tabIndex={0} className={`${screenText} max-h-80 min-h-32 rounded-b-none`}>
        {lines.length === 0 && <p className="text-muted">Type a command below and press Enter. Type help for a list.</p>}
        {lines.map((line, index) => (
          <pre key={index} className="mb-3 font-mono">
            <span className="text-muted">{prompt}</span> {line.typed}
            {"\n"}
            {line.output}
          </pre>
        ))}
      </div>
      <form onSubmit={run} className="flex items-center gap-2 rounded-b-md border border-t-0 border-control bg-page pl-4 font-mono text-sm">
        <span className="max-w-1/2 shrink-0 truncate text-muted" aria-hidden="true">
          {prompt}
        </span>
        <input
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          onKeyDown={recall}
          aria-label="Command"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
          className="min-h-11 min-w-0 flex-1 bg-transparent"
        />
        <button type="submit" className="min-h-11 shrink-0 px-4 font-sans font-semibold text-accent">
          Run
        </button>
      </form>
    </div>
  );
}

/** Each setting with the right choice and why. The screens can be opened again to compare. */
export function SimulationReview({ question, answer }: { question: Simulation; answer: string | undefined }) {
  const picks = pickedFields(answer);
  const fields = fieldsOf(question);
  const right = fields.filter((field) => picks[field.id] === field.answer).length;
  const textOf = (field: Field, id?: string) => field.options.find((option) => option.id === id)?.text;

  return (
    <>
      <p className="mt-3 font-semibold">
        {right} of {fields.length} settings right
      </p>
      <ul className="mt-3 space-y-4">
        {fields.map((field) => (
          <li key={field.id} className="wrap-anywhere">
            <InlineCode text={field.label} />
            {/[?:.]$/.test(field.label) ? " " : ": "}
            <strong className="text-right-answer">{textOf(field, field.answer)}</strong>
            {picks[field.id] !== field.answer && (
              <span className="text-wrong"> (you picked {textOf(field, picks[field.id]) ?? "nothing"})</span>
            )}
            <span className="block text-muted">
              <InlineCode text={field.why} />
            </span>
          </li>
        ))}
      </ul>
      <details className="mt-4">
        <summary className="min-h-11 py-2.5 text-accent underline underline-offset-4">Look at the screens again</summary>
        <div className="mt-2">
          <Screens screens={question.screens} />
        </div>
      </details>
    </>
  );
}
