import Studio from "@/components/Studio";
import { headers } from "next/headers";
import { isAdmin } from "@/lib/server";
export const dynamic = "force-dynamic";
export default async function Page() {
  const h = await headers();
  const request = new Request("https://store.local/looks-hut-admin", { headers: h });
  if (!(await isAdmin(request)))
    return (
      <main className="studio">
        <a href="/">← LOOKS HUT</a>
        <h1>Store owner access</h1>
        <p>Sign in with the store owner account to manage the collection.</p>
        <a href="/signin-with-chatgpt?return_to=%2Flooks-hut-admin" target="_top">
          Sign in
        </a>
      </main>
    );
  return <Studio />;
}
