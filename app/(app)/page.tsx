import { Dashboard } from "@/components/dashboard";
import { Activity } from "@/components/activity";
import { Storage } from "@/components/storage";
import { Hero } from "@/components/ui";
export const dynamic = "force-dynamic";
export default function Home() {
  return (
    <>
      <Hero title="Home" subtitle="How your rent is doing today." />
      <Dashboard />
      <Storage />
      <Activity limit={10} />
    </>
  );
}
