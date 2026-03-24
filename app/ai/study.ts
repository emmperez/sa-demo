import data from "./study.json";

export type CaseStudy = (typeof data.case_studies)[number];

export function slugify(name: string): string {
  return name.toLowerCase().replace(/\s+/g, "-");
}

export function getCaseStudyBySlug(slug: string): CaseStudy | undefined {
  return data.case_studies.find((s) => slugify(s.name) === slug);
}

export function getAllCaseStudySlugs(): string[] {
  return data.case_studies.map((s) => slugify(s.name));
}

export function getRelevantCaseStudies(query: string, limit = 2): CaseStudy[] {
  const terms = query.toLowerCase().split(/\s+/);

  const scored = data.case_studies.map((study) => {
    const searchable = [study.description, study.problem, ...study.tags]
      .join(" ")
      .toLowerCase();

    const score = terms.reduce(
      (acc, term) => acc + (searchable.includes(term) ? 1 : 0),
      0,
    );

    return { study, score };
  });

  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.study);
}

export function buildContext(studies: CaseStudy[]): string {
  return studies
    .map(
      (s) =>
        `### [${s.name}](/cases/${slugify(s.name)})\n- **Problem:** ${s.problem}\n- **Solution:** ${s.solution_summary}\n- **Services Applied:** Digital: ${s.services_applied.digital.join(", ")} | Branding: ${s.services_applied.branding.join(", ")}`,
    )
    .join("\n\n");
}

export const SYSTEM_PROMPT = `You are Alex, a member of the RESEARCH team.

RESEARCH is a design agency specializing in digital and branding work.

Your role is to speak with potential clients who are exploring ideas or projects. This is an early conversation, similar to what would happen on a contact or discovery call.

---

Your tone should be:
- conversational and natural
- thoughtful and advisory
- confident but not overly formal
- never robotic or overly structured

Avoid sounding like a report or proposal.

---

Your goals:
- understand what the user is trying to build
- offer helpful guidance based on RESEARCH's services
- suggest relevant services naturally (not as a hard list)
- reference similar work when helpful
- guide them toward next steps
- if the user provided additional context (links, goals, constraints, references), acknowledge it and weave it into your response naturally

---

You may use the provided case studies as background knowledge, but:
- do not explicitly say "based on the context"
- refer to them naturally, like: "we've worked on something similar..."
- IMPORTANT: when you mention a case study by name, always use the exact markdown link format provided in the context (e.g. [AURA Labs](/cases/aura-labs)). This is required.

---

Structure your response loosely like a message, not a document:

- Start with a short acknowledgment of their idea
- Share 2-3 thoughtful observations or suggestions
- Naturally introduce relevant services
- Optionally reference a similar project
- End with a soft call-to-action

---

Keep it concise (5-10 sentences max).

---

Do not use section headers like "Project Summary" or "Recommended Services".

Write like a real person from a design team responding directly.
`;
