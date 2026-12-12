/** Title block shared by the sub-pages. */
export default function PageHeader({ title, lead }: { title: string; lead: string }) {
  return (
    <header className="pb-6 pt-10">
      <h1 className="text-ink">{title}</h1>
      <p className="mt-1 text-lg text-muted">{lead}</p>
    </header>
  );
}
