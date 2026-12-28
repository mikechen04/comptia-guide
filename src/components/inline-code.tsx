/** Shows plain text from quizzes and tasks, with `text in backticks` styled as code. */
export function InlineCode({ text }: { text: string }) {
  return text.split("`").map((part, index) =>
    index % 2 ? (
      <code key={index} className="font-mono text-[0.9em] wrap-break-word">
        {part}
      </code>
    ) : (
      part
    ),
  );
}
