import { notFound } from "next/navigation";
import Link from "next/link";
import { getCaseStudyBySlug, getAllCaseStudySlugs, slugify } from "@/app/ai/study";

export function generateStaticParams() {
  return getAllCaseStudySlugs().map((slug) => ({ slug }));
}

export default async function CaseStudyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const study = getCaseStudyBySlug(slug);

  if (!study) notFound();

  return (
    <div className="min-h-screen bg-stone-100">
      <div className="mx-auto max-w-3xl px-8 py-16">
        <Link
          href="/"
          className="mb-12 inline-block text-sm text-stone-500 hover:text-stone-900"
        >
          &larr; Back
        </Link>

        <span className="mb-8 block text-sm font-medium tracking-tight text-stone-900">
          RESEARCH
        </span>

        <h1 className="mb-3 text-3xl font-semibold tracking-tight text-stone-900 md:text-4xl">
          {study.name}
        </h1>
        <p className="mb-10 text-lg text-stone-500">{study.description}</p>

        <section className="mb-8">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-stone-400">
            Problem
          </h2>
          <p className="text-base leading-relaxed text-stone-800">
            {study.problem}
          </p>
        </section>

        <section className="mb-8">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-stone-400">
            Solution
          </h2>
          <p className="text-base leading-relaxed text-stone-800">
            {study.solution_summary}
          </p>
        </section>

        <section className="mb-8">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-stone-400">
            Full Case Study
          </h2>
          <p className="text-base leading-relaxed text-stone-800">
            {study.full_case_study}
          </p>
        </section>

        <section className="mb-8">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-stone-400">
            Services Applied
          </h2>
          <div className="flex flex-wrap gap-2">
            {[
              ...study.services_applied.digital,
              ...study.services_applied.branding,
            ].map((service) => (
              <span
                key={service}
                className="rounded-full bg-stone-200 px-3 py-1 text-xs font-medium text-stone-700"
              >
                {service}
              </span>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-stone-400">
            Tags
          </h2>
          <div className="flex flex-wrap gap-2">
            {study.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-stone-300 px-3 py-1 text-xs text-stone-600"
              >
                {tag}
              </span>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
