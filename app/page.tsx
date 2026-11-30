import Store from "@/components/Store";
import { readCatalog } from "@/lib/server";
export const dynamic = "force-dynamic";
export default async function Page() {
  return <Store initialProducts={await readCatalog()} />;
}
