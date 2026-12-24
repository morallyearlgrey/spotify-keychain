import { DisplayForm } from "@/components/displays";
import { requirePageAccount } from "@/lib/server/auth";
export default async function Page() {
  await requirePageAccount();
  return <DisplayForm mode="playlist" />;
}
