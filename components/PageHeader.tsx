import type { LucideIcon } from "lucide-react";

/** Title block shared by the sub-pages. The icon matches the page's menu item. */
export default function PageHeader({ title, lead, icon: Icon }: { title: string; lead: string; icon: LucideIcon }) {
  return (
    <header className="flex items-center gap-3 pb-6 pt-10 sm:gap-4">
      <Icon aria-hidden="true" className="h-10 w-10 flex-shrink-0 text-ink sm:h-12 sm:w-12" strokeWidth={1.75} />
      <div className="min-w-0">
        <h1 className="text-ink">{title}</h1>
        <p className="mt-1 text-lg text-muted">{lead}</p>
      </div>
    </header>
  );
}
