import { Dashboard } from "@/components/dashboard";
import { Hero } from "@/components/ui";
export const dynamic = "force-dynamic";
export default function Home() {
  return (
    <>
      <Hero title="Home" subtitle="How your rent is doing today." />
      <Dashboard />
    </>
  );
}
