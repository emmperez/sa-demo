import { streamText } from "ai";
import { gateway } from "ai";
import type { UIMessage } from "ai";
import {
  getRelevantCaseStudies,
  buildContext,
  SYSTEM_PROMPT,
} from "@/app/ai/study";

function extractTextFromMessages(messages: UIMessage[]): string {
  return messages
    .filter((m) => m.role === "user")
    .flatMap((m) => m.parts)
    .filter((p): p is { type: "text"; text: string } => p.type === "text")
    .map((p) => p.text)
    .join("\n");
}

export async function POST(request: Request) {
  const { messages } = (await request.json()) as { messages: UIMessage[] };

  const userText = extractTextFromMessages(messages);
  const studies = getRelevantCaseStudies(userText);
  const context = buildContext(studies);

  const result = streamText({
    model: gateway("openai/gpt-4o-mini"),
    system: SYSTEM_PROMPT,
    prompt: `## User's Project Description\n${userText}\n\n## Relevant Case Studies\n${context}`,
  });

  return result.toUIMessageStreamResponse();
}
