import type { Metadata } from "next";
import EcosystemDirectoryClient from "./EcosystemDirectoryClient";

export const metadata: Metadata = {
  title: "Ecosystem Directory — PakStartups",
  description: "Find the organizations that will help you grow. Our curated database connects founders with Pakistan's top-tier support systems.",
};

export default function EcosystemPage() {
  return (
    <>
      {/* Header */}
      <section className="bg-mint py-20 px-8 text-center">
        <h1 className="font-display text-5xl md:text-6xl font-bold text-ink tracking-tight mb-4">Ecosystem Directory</h1>
        <p className="text-ink-soft text-lg max-w-2xl mx-auto">
          Incubators, accelerators, investors and government programs that support Pakistani startups. Listed by volunteers; check each organisation&apos;s own site for current details.
        </p>
      </section>

      <EcosystemDirectoryClient />
    </>
  );
}
