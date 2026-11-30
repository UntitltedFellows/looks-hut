import Store from "@/components/Store";
import { readCatalog } from "@/lib/server";
export const dynamic = "force-dynamic";
export const metadata = { title: "Shop | LOOKS HUT" };
export default async function Page() {
  return <Store shopPage initialProducts={await readCatalog()} />;
}
