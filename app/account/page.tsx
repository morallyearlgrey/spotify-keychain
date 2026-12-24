import { Account } from "@/components/account";
import { requirePageAccount } from "@/lib/server/auth";
export default async function Page() {
  await requirePageAccount();
  return <Account />;
}
