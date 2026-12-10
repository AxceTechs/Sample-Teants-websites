import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verify } from "./session";
export async function requireSession() {
  const user = await verify((await cookies()).get("session")?.value);
  if (!user) redirect("/login");
  return user;
}
