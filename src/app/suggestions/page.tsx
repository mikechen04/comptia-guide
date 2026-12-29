import type { Metadata } from "next";
import { SuggestionBox } from "@/components/feedback";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Suggestions",
  description: `Suggest an idea for ${site.name}.`,
};

export default function SuggestionsPage() {
  return (
    <div className="max-w-2xl">
      <h1 className="text-4xl font-bold tracking-tight">Suggestions</h1>
      <p className="mt-4 mb-10 text-lg text-muted">
        What would make this site better? You don&apos;t need an account. If a lesson or question is wrong, use its
        &quot;Report a mistake&quot; link instead, so it&apos;s clear which one you mean.
      </p>
      <SuggestionBox />
    </div>
  );
}
