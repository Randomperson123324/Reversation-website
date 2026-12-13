import { getUpdates } from "@/lib/githubUpdates";

export const revalidate = 3600;

/** The date of the newest update, for the footer link. */
export async function GET() {
  const [latest] = await getUpdates();
  return Response.json({ date: latest.date });
}
