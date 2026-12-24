import { Keychain } from "@/components/keychain";
import { requirePageAccount } from "@/lib/server/auth";
export default async function Page() {
  await requirePageAccount();
  return <Keychain />;
}
