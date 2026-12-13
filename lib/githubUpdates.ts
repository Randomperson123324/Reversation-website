import { CHANGELOG } from "@/lib/changelog";

/* The update history comes from the commits on the live branch, read from GitHub
   on the server. The first line of each commit message is what visitors see. */

const REPO = "Randomperson123324/Reversation-website";
const BRANCH = "main";
const BKK_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit" });

export type Update = { date: string; changes: string[] };

type Commit = { commit: { message: string; committer: { date: string } }; parents: unknown[] };

/** Commit titles grouped by day, newest first. Covers the latest 100 commits. */
export async function getUpdates(): Promise<Update[]> {
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/commits?sha=${BRANCH}&per_page=100`, {
      headers: { accept: "application/vnd.github+json", "user-agent": "smc-room-booking" },
      // Asked again at most once an hour: GitHub limits how often it answers without a key.
      next: { revalidate: 3600 },
    });
    if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
    const commits: Commit[] = await res.json();

    const days = new Map<string, Set<string>>();
    for (const { commit, parents } of commits) {
      if (parents.length > 1) continue; // merge commits only repeat what they merge
      const title = commit.message.split("\n")[0].trim();
      if (!title) continue;
      const day = BKK_DAY.format(new Date(commit.committer.date));
      // A set, so a title used several times in a day is listed once.
      days.set(day, (days.get(day) ?? new Set()).add(title));
    }
    if (!days.size) throw new Error("GitHub listed no commits");

    return Array.from(days, ([date, titles]) => ({ date, changes: Array.from(titles) }))
      .sort((a, b) => b.date.localeCompare(a.date));
  } catch (error) {
    console.warn("Update history: showing the saved list.", error);
    return CHANGELOG;
  }
}
