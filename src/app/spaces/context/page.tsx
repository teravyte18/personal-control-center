import Link from "next/link";
import { pccAiEnabled } from "@/server/ai-features";
import ContextInspector from "./screen";

export const dynamic = "force-dynamic";

export default function Page() {
  if (pccAiEnabled()) return <ContextInspector />;
  return (
    <section className="pcc-page">
      <h1 className="text-3xl font-semibold">PCC AI is paused</h1>
      <Link href="/" className="pcc-control mt-4">Back to Home</Link>
    </section>
  );
}
