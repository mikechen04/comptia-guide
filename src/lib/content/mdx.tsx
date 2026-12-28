import { evaluate } from "@mdx-js/mdx";
import * as runtime from "react/jsx-runtime";
import remarkGfm from "remark-gfm";

const components = {
  /** A point worth remembering: <Note title="On the exam">...</Note> */
  Note: ({ title, children }: { title: string; children: React.ReactNode }) => (
    <aside className="rounded-lg border border-line bg-surface p-5">
      <p className="font-semibold text-accent">{title}</p>
      <div className="mt-1 space-y-3">{children}</div>
    </aside>
  ),
  // Wide tables scroll on their own instead of stretching the page on phones.
  table: (props: React.ComponentProps<"table">) => (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Table">
      <table {...props} />
    </div>
  ),
};

/** Turns a lesson's MDX into page content. Runs at build time, not in the browser. */
export async function renderMdx(source: string): Promise<React.ReactNode> {
  const { default: Content } = await evaluate(source, { ...runtime, remarkPlugins: [remarkGfm] });
  return <Content components={components} />;
}
