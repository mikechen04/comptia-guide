"use client";

import { useState } from "react";
import { InlineCode } from "@/components/inline-code";
import { MoveButton } from "@/components/move-button";
import type { ExamQuestion, ExamQuestionOf } from "@/lib/content/schema";
import { matchAnswer, orderAnswer, pickedMatches, pickedOptions, pickedOrder, pickOption, shuffle } from "@/lib/exam";
import { mixUp } from "@/lib/task";
import { SimulationInput } from "./simulation";

type InputProps<T> = { question: T; seed: string; answer: string | undefined; onAnswer: (answer: string) => void };

export function AnswerInput({ question, ...rest }: InputProps<ExamQuestion>) {
  if (question.type === "choice") return <ChoiceInput question={question} {...rest} />;
  if (question.type === "match") return <MatchInput question={question} {...rest} />;
  if (question.type === "simulation") return <SimulationInput question={question} {...rest} />;
  return <OrderInput question={question} {...rest} />;
}

function ChoiceInput({ question, seed, answer, onAnswer }: InputProps<ExamQuestionOf<"choice">>) {
  const picked = pickedOptions(answer);
  const needed = question.answers.length;

  return (
    <fieldset aria-describedby="prompt" className="max-w-3xl">
      <legend className="sr-only">Answers</legend>
      {needed > 1 && (
        <p role="status" className="mb-4 text-muted">
          {picked.length} of {needed} picked.{picked.length > needed && ` Take ${picked.length - needed} away.`}
        </p>
      )}
      <div className="space-y-2.5">
        {shuffle(question.options, seed + question.id).map((option) => (
          <label
            key={option.id}
            className={`flex cursor-pointer gap-3 rounded-md border bg-surface px-4 py-3 ${
              picked.includes(option.id) ? "border-accent" : "border-line hover:border-control"
            }`}
          >
            <input
              type={needed > 1 ? "checkbox" : "radio"}
              name={question.id}
              checked={picked.includes(option.id)}
              onChange={() => onAnswer(pickOption(question, answer, option.id))}
              className="mt-1 size-4 shrink-0 accent-accent"
            />
            <span className="min-w-0 wrap-anywhere">
              <InlineCode text={option.text} />
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function MatchInput({ question, seed, answer, onAnswer }: InputProps<ExamQuestionOf<"match">>) {
  const picks = pickedMatches(question, answer);
  const choices = shuffle([...new Set(question.pairs.map((pair) => pair.right))], seed + question.id);

  return (
    <ul className="max-w-3xl space-y-5">
      {shuffle(question.pairs, question.id + seed).map((pair) => (
        <li key={pair.id} className="grid gap-2 sm:grid-cols-2 sm:items-center sm:gap-6">
          <label htmlFor={`match-${pair.id}`}>
            <InlineCode text={pair.left} />
          </label>
          <select
            id={`match-${pair.id}`}
            value={picks[pair.id] ?? ""}
            onChange={(event) => onAnswer(matchAnswer(question, { ...picks, [pair.id]: event.target.value }))}
            className="min-h-11 w-full rounded-md border border-control bg-surface px-3"
          >
            <option value="">Choose one</option>
            {choices.map((choice) => (
              <option key={choice}>{choice}</option>
            ))}
          </select>
        </li>
      ))}
    </ul>
  );
}

function OrderInput({ question, seed, answer, onAnswer }: InputProps<ExamQuestionOf<"order">>) {
  const [moved, setMoved] = useState("");
  const right = question.steps.map((step) => step.id);
  const mixed = shuffle(right, seed + question.id);
  // Never start in the right order, since steps that weren't moved count as blank.
  const order = pickedOrder(answer) ?? (mixed.join() === right.join() ? mixUp(right) : mixed);
  const textOf = (id: string) => question.steps.find((step) => step.id === id)?.text ?? "";

  function move(from: number, to: number) {
    const next = [...order];
    const [id] = next.splice(from, 1);
    if (!id) return;
    next.splice(to, 0, id);
    onAnswer(orderAnswer(next));
    setMoved(`Moved to position ${to + 1} of ${order.length}: ${textOf(id)}`);
  }

  return (
    <>
      <ol className="max-w-3xl space-y-2.5">
        {order.map((id, index) => (
          <li key={id} className="flex items-center gap-3 rounded-md border border-line bg-surface py-2 pl-4 pr-2">
            <span className="w-5 shrink-0 text-muted tabular-nums">{index + 1}.</span>
            <span className="flex-1">
              <InlineCode text={textOf(id)} />
            </span>
            <MoveButton label={`Move up: ${textOf(id)}`} up disabled={index === 0} onClick={() => move(index, index - 1)} />
            <MoveButton label={`Move down: ${textOf(id)}`} disabled={index === order.length - 1} onClick={() => move(index, index + 1)} />
          </li>
        ))}
      </ol>
      <p aria-live="polite" className="sr-only">
        {moved}
      </p>
    </>
  );
}
