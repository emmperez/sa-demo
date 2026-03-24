"use client";

import { useState, useEffect, useRef } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowRight, Check, Calendar, Clock } from "lucide-react";
import Image from "next/image";

interface IntakeAnswers {
  description: string;
  project_type: string;
  stage: string;
  needs: string[];
  timeline: string;
  additional_context: string;
}

type QuestionStep = 1 | 2 | 3 | 4 | 5 | 6 | "complete";

const PROJECT_TYPES = [
  "New product or platform",
  "Brand or identity",
  "Website or digital experience",
  "Something else",
];

const STAGES = ["Just an idea", "Early build / MVP", "Already live"];

const NEEDS = ["Strategy", "Branding", "Web / development", "Not sure yet"];

const TIMELINES = ["Exploring", "1–3 months", "3+ months"];

function getNextBusinessDays(
  count: number,
): { label: string; value: string }[] {
  const days: { label: string; value: string }[] = [];
  const date = new Date();
  while (days.length < count) {
    date.setDate(date.getDate() + 1);
    const day = date.getDay();
    if (day !== 0 && day !== 6) {
      days.push({
        label: date.toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
        }),
        value: date.toISOString().split("T")[0],
      });
    }
  }
  return days;
}

const AVAILABLE_TIMES = [
  "10:00 AM",
  "11:30 AM",
  "1:00 PM",
  "2:30 PM",
  "4:00 PM",
];

const QUESTIONS: Record<number, string> = {
  1: "How could we help?",
  2: "What type of project is this?",
  3: "Where are you at with it?",
  4: "What do you need from us?",
  5: "When are you hoping to get started?",
  6: "Anything else you'd like Alex to know?",
};

export function IntakeChat() {
  const [currentStep, setCurrentStep] = useState<QuestionStep>(1);
  const [answers, setAnswers] = useState<Partial<IntakeAnswers>>({
    needs: [],
  });
  const [textInput, setTextInput] = useState("");
  const [additionalInput, setAdditionalInput] = useState("");
  const [displayedText, setDisplayedText] = useState("");
  const [isTypingAnimation, setIsTypingAnimation] = useState(true);
  const [currentQuestion, setCurrentQuestion] = useState(QUESTIONS[1]);
  const [availableDates] = useState(() => getNextBusinessDays(5));
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [booked, setBooked] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const { messages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat" }),
  });

  const isStreaming = status === "streaming" || status === "submitted";

  // Typing animation effect
  useEffect(() => {
    if (!currentQuestion) return;

    setDisplayedText("");
    setIsTypingAnimation(true);

    let index = 0;
    const interval = setInterval(() => {
      if (index < currentQuestion.length) {
        setDisplayedText(currentQuestion.slice(0, index + 1));
        index++;
      } else {
        clearInterval(interval);
        setIsTypingAnimation(false);
      }
    }, 30);

    return () => clearInterval(interval);
  }, [currentQuestion]);

  // Focus input when step 1 typing animation completes
  useEffect(() => {
    if (currentStep === 1 && !isTypingAnimation && inputRef.current) {
      inputRef.current.focus();
    }
  }, [currentStep, isTypingAnimation]);

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;

    setAnswers((prev) => ({ ...prev, description: textInput }));
    setTextInput("");
    setCurrentStep(2);
    setCurrentQuestion(QUESTIONS[2]);
  };

  const handleSingleSelect = (
    value: string,
    field: keyof IntakeAnswers,
    nextStep: QuestionStep,
  ) => {
    setAnswers((prev) => ({ ...prev, [field]: value }));

    if (nextStep === "complete") {
      setCurrentStep("complete");
      const finalAnswers: IntakeAnswers = {
        description: answers.description || "",
        project_type:
          field === "project_type" ? value : answers.project_type || "",
        stage: field === "stage" ? value : answers.stage || "",
        needs: answers.needs || [],
        timeline: field === "timeline" ? value : answers.timeline || "",
        additional_context: answers.additional_context || "",
      };

      setCurrentQuestion("");
      setDisplayedText("");

      setTimeout(() => {
        sendMessage({
          text: JSON.stringify(finalAnswers),
        });
      }, 300);
    } else {
      setCurrentStep(nextStep);
      setCurrentQuestion(QUESTIONS[nextStep]);
    }
  };

  const handleMultiSelect = (value: string) => {
    setAnswers((prev) => {
      const currentNeeds = prev.needs || [];
      const newNeeds = currentNeeds.includes(value)
        ? currentNeeds.filter((n) => n !== value)
        : [...currentNeeds, value];
      return { ...prev, needs: newNeeds };
    });
  };

  const handleMultiSubmit = () => {
    const selectedNeeds = answers.needs || [];
    if (selectedNeeds.length === 0) return;

    setCurrentStep(5);
    setCurrentQuestion(QUESTIONS[5]);
  };

  const handleAdditionalSubmit = () => {
    setAnswers((prev) => ({ ...prev, additional_context: additionalInput }));
    setCurrentStep("complete");

    const finalAnswers: IntakeAnswers = {
      description: answers.description || "",
      project_type: answers.project_type || "",
      stage: answers.stage || "",
      needs: answers.needs || [],
      timeline: answers.timeline || "",
      additional_context: additionalInput,
    };

    setCurrentQuestion("");
    setDisplayedText("");

    setTimeout(() => {
      sendMessage({ text: JSON.stringify(finalAnswers) });
    }, 300);
  };

  const getTextFromParts = (parts: Array<{ type: string; text?: string }>) => {
    return parts
      .filter((p): p is { type: "text"; text: string } => p.type === "text")
      .map((p) => p.text)
      .join("");
  };

  const getStreamedResponse = () => {
    const assistantMessages = messages.filter((m) => m.role === "assistant");
    if (assistantMessages.length === 0) return "";
    return assistantMessages
      .map((m) =>
        getTextFromParts(m.parts as Array<{ type: string; text?: string }>),
      )
      .join("");
  };

  return (
    <div className="flex min-h-screen bg-stone-100">
      {/* Left side - Chat */}
      <div className="flex w-full flex-col justify-center px-8 py-12 md:w-1/2 md:px-16 lg:px-24">
        <div className="max-w-xl">
          {/* Logo */}
          <span className="mb-16 block text-sm font-medium tracking-tight text-stone-900">
            RESEARCH
          </span>

          {/* Main conversation area */}
          <div className="space-y-8">
            {/* Alex's intro - always visible */}
            <p className="text-sm text-stone-500">
              {"Hi, I'm Alex — your point of contact here at RESEARCH."}
            </p>

            {/* Current question with typing effect */}
            {currentStep !== "complete" && (
              <div suppressHydrationWarning>
                <h1 className="text-2xl font-normal leading-relaxed text-stone-900 md:text-3xl lg:text-4xl">
                  {displayedText}
                  {isTypingAnimation && (
                    <span className="ml-0.5 inline-block h-8 w-0.5 animate-pulse bg-stone-900" />
                  )}
                </h1>
              </div>
            )}

            {/* Streamed response after completion */}
            {currentStep === "complete" && (
              <div className="min-h-30">
                {isStreaming && messages.length === 0 && (
                  <p className="text-2xl font-normal leading-relaxed text-stone-400 md:text-3xl lg:text-4xl">
                    Thinking…
                  </p>
                )}
                {(messages.length > 0 || getStreamedResponse()) && (
                  <div className="max-w-none text-sm leading-relaxed text-stone-900 [&_h2]:mt-6 [&_h2]:mb-2 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-stone-900 [&_h3]:mt-4 [&_h3]:mb-1 [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-stone-900 [&_li]:ml-4 [&_li]:list-disc [&_li]:text-stone-800 [&_strong]:font-semibold [&_strong]:text-stone-900 [&_ul]:my-2 [&_ul]:space-y-1">
                    <div
                      dangerouslySetInnerHTML={{
                        __html: formatMarkdown(getStreamedResponse()),
                      }}
                    />
                    {isStreaming && (
                      <span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-stone-900" />
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Book a call */}
            {currentStep === "complete" &&
              !isStreaming &&
              getStreamedResponse() && (
                <div className="border-t border-stone-200 pt-8">
                  {!booked ? (
                    <div className="space-y-5">
                      <p className="text-sm font-medium text-stone-900">
                        Want to take this further? Book a discovery call with
                        Alex.
                      </p>

                      <div>
                        <div className="mb-2 flex items-center gap-1.5 text-xs text-stone-500">
                          <Calendar className="h-3.5 w-3.5" />
                          Pick a date
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {availableDates.map((d) => (
                            <Button
                              key={d.value}
                              variant={
                                selectedDate === d.value ? "default" : "outline"
                              }
                              className={cn(
                                "rounded-full px-4 py-2 text-xs",
                                selectedDate === d.value
                                  ? "bg-stone-900 text-white hover:bg-stone-800"
                                  : "border-stone-300 bg-white text-stone-900 hover:bg-stone-100",
                              )}
                              onClick={() => setSelectedDate(d.value)}
                            >
                              {d.label}
                            </Button>
                          ))}
                        </div>
                      </div>

                      {selectedDate && (
                        <div>
                          <div className="mb-2 flex items-center gap-1.5 text-xs text-stone-500">
                            <Clock className="h-3.5 w-3.5" />
                            Pick a time
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {AVAILABLE_TIMES.map((t) => (
                              <Button
                                key={t}
                                variant={
                                  selectedTime === t ? "default" : "outline"
                                }
                                className={cn(
                                  "rounded-full px-4 py-2 text-xs",
                                  selectedTime === t
                                    ? "bg-stone-900 text-white hover:bg-stone-800"
                                    : "border-stone-300 bg-white text-stone-900 hover:bg-stone-100",
                                )}
                                onClick={() => setSelectedTime(t)}
                              >
                                {t}
                              </Button>
                            ))}
                          </div>
                        </div>
                      )}

                      {selectedDate && selectedTime && (
                        <Button
                          className="rounded-full bg-stone-900 px-6 text-white hover:bg-stone-800"
                          onClick={() => setBooked(true)}
                        >
                          Confirm booking
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-xl bg-white p-6 text-center">
                      <p className="text-sm font-medium text-stone-900">
                        You&apos;re booked!
                      </p>
                      <p className="mt-1 text-xs text-stone-500">
                        {
                          availableDates.find((d) => d.value === selectedDate)
                            ?.label
                        }{" "}
                        at {selectedTime} with Alex
                      </p>
                      <p className="mt-3 text-xs text-stone-400">
                        A confirmation email would be sent to your inbox.
                      </p>
                    </div>
                  )}
                </div>
              )}

            {/* Input area */}
            <div className="pt-4">
              {currentStep === 1 && !isTypingAnimation && (
                <form onSubmit={handleTextSubmit} className="flex gap-3">
                  <Input
                    ref={inputRef}
                    value={textInput}
                    onChange={(e) => setTextInput(e.target.value)}
                    placeholder="Describe your idea, product, or brand…"
                    className="flex-1 rounded-full border-stone-300 bg-white px-5 py-3 text-base text-stone-900 placeholder:text-stone-400 focus-visible:ring-1 focus-visible:ring-stone-400"
                  />
                  <Button
                    type="submit"
                    size="icon"
                    className="h-12 w-12 shrink-0 rounded-full bg-stone-900 text-white hover:bg-stone-800"
                    disabled={!textInput.trim()}
                  >
                    <ArrowRight className="h-5 w-5" />
                    <span className="sr-only">Submit</span>
                  </Button>
                </form>
              )}

              {currentStep === 2 && !isTypingAnimation && (
                <div className="flex flex-wrap gap-2">
                  {PROJECT_TYPES.map((type) => (
                    <Button
                      key={type}
                      variant="outline"
                      className="rounded-full border-stone-300 bg-white px-5 py-2.5 text-sm text-stone-900 hover:bg-stone-900 hover:text-white"
                      onClick={() =>
                        handleSingleSelect(type, "project_type", 3)
                      }
                    >
                      {type}
                    </Button>
                  ))}
                </div>
              )}

              {currentStep === 3 && !isTypingAnimation && (
                <div className="flex flex-wrap gap-2">
                  {STAGES.map((stage) => (
                    <Button
                      key={stage}
                      variant="outline"
                      className="rounded-full border-stone-300 bg-white px-5 py-2.5 text-sm text-stone-900 hover:bg-stone-900 hover:text-white"
                      onClick={() => handleSingleSelect(stage, "stage", 4)}
                    >
                      {stage}
                    </Button>
                  ))}
                </div>
              )}

              {currentStep === 4 && !isTypingAnimation && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {NEEDS.map((need) => {
                      const isSelected = answers.needs?.includes(need);
                      return (
                        <Button
                          key={need}
                          variant={isSelected ? "default" : "outline"}
                          className={cn(
                            "rounded-full px-5 py-2.5 text-sm transition-all",
                            isSelected
                              ? "bg-stone-900 text-white hover:bg-stone-800"
                              : "border-stone-300 bg-white text-stone-900 hover:bg-stone-100",
                          )}
                          onClick={() => handleMultiSelect(need)}
                        >
                          {isSelected && (
                            <Check className="mr-1.5 h-3.5 w-3.5" />
                          )}
                          {need}
                        </Button>
                      );
                    })}
                  </div>
                  {(answers.needs?.length || 0) > 0 && (
                    <Button
                      onClick={handleMultiSubmit}
                      className="rounded-full bg-stone-900 px-6 text-white hover:bg-stone-800"
                    >
                      Continue
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  )}
                </div>
              )}

              {currentStep === 5 && !isTypingAnimation && (
                <div className="flex flex-wrap gap-2">
                  {TIMELINES.map((timeline) => (
                    <Button
                      key={timeline}
                      variant="outline"
                      className="rounded-full border-stone-300 bg-white px-5 py-2.5 text-sm text-stone-900 hover:bg-stone-900 hover:text-white"
                      onClick={() =>
                        handleSingleSelect(timeline, "timeline", 6)
                      }
                    >
                      {timeline}
                    </Button>
                  ))}
                </div>
              )}

              {currentStep === 6 && !isTypingAnimation && (
                <div className="space-y-3">
                  <textarea
                    value={additionalInput}
                    onChange={(e) => setAdditionalInput(e.target.value)}
                    placeholder="Links, references, goals, constraints…"
                    rows={3}
                    className="w-full resize-none rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-1 focus:ring-stone-400"
                  />
                  <div className="flex gap-2">
                    <Button
                      className="rounded-full bg-stone-900 px-6 text-white hover:bg-stone-800"
                      onClick={handleAdditionalSubmit}
                    >
                      {additionalInput.trim() ? "Submit" : "Skip"}
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Right side - Alex image */}
      <div className="hidden md:block md:w-1/2">
        <div className="relative h-full w-full">
          <Image
            src="/alex.jpg"
            alt="Alex from RESEARCH"
            fill
            sizes="50vw"
            className="object-cover object-center"
            priority
          />
        </div>
      </div>
    </div>
  );
}

/** Minimal markdown-to-HTML for streaming output (headings, bold, lists, links) */
function formatMarkdown(text: string): string {
  return text
    .replace(/^## (.+)$/gm, "<h2>$1</h2>")
    .replace(/^### (.+)$/gm, "<h3>$1</h3>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(
      /\[([^\]]+)\]\(([^)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer" class="underline text-stone-900 hover:text-stone-600">$1</a>',
    )
    .replace(/^- (.+)$/gm, "<li>$1</li>")
    .replace(/(<li>.*<\/li>\n?)+/g, "<ul>$&</ul>")
    .replace(/\n{2,}/g, "</p><p>")
    .replace(/\n/g, "<br>");
}
