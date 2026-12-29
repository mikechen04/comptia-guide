type Section = { title: string; body: React.ReactNode };

/** A plain page of headed sections, such as the privacy policy. */
export function TextPage({ title, updated, sections }: { title: string; updated: string; sections: Section[] }) {
  return (
    <article className="max-w-2xl">
      <h1 className="text-4xl font-bold tracking-tight">{title}</h1>
      <p className="mt-3 text-muted">Last updated {updated}</p>
      {sections.map((section) => (
        <section key={section.title} className="mt-10">
          <h2 className="text-2xl font-bold">{section.title}</h2>
          <div className="prose mt-4">{section.body}</div>
        </section>
      ))}
    </article>
  );
}
