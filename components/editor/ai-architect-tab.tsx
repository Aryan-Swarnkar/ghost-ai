"use client"

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react"
import { Bot, SendHorizontal } from "lucide-react"

import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

const STARTER_PROMPTS = [
  "Design an e-commerce backend",
  "Create a chat app architecture",
  "Build a CI/CD pipeline",
] as const

const DEMO_ASSISTANT_REPLY =
  "This is a UI preview of Ghost AI. Live architecture generation is not connected yet."

const TEXTAREA_MIN_HEIGHT = 72
const TEXTAREA_MAX_HEIGHT = 160

type ChatRole = "user" | "assistant"

interface ChatMessage {
  id: string
  role: ChatRole
  content: string
}

export function AiArchitectTab() {
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const nextMessageId = useRef(0)
  const [draft, setDraft] = useState("")
  const [messages, setMessages] = useState<ChatMessage[]>([])

  const resizeTextarea = useCallback(() => {
    const textarea = textareaRef.current

    if (!textarea) return

    textarea.style.height = "auto"
    const nextHeight = Math.min(
      Math.max(textarea.scrollHeight, TEXTAREA_MIN_HEIGHT),
      TEXTAREA_MAX_HEIGHT
    )

    textarea.style.height = `${nextHeight}px`
    textarea.style.overflowY =
      textarea.scrollHeight > TEXTAREA_MAX_HEIGHT ? "auto" : "hidden"
  }, [])

  useEffect(() => {
    resizeTextarea()
  }, [draft, resizeTextarea])

  useEffect(() => {
    if (messages.length === 0) return

    const viewport = scrollAreaRef.current?.querySelector<HTMLElement>(
      '[data-slot="scroll-area-viewport"]'
    )

    viewport?.scrollTo({ top: viewport.scrollHeight })
  }, [messages.length])

  function sendMessage(rawContent: string) {
    const content = rawContent.trim()

    if (!content) return

    const userMessage: ChatMessage = {
      id: `message-${++nextMessageId.current}`,
      role: "user",
      content,
    }
    const assistantMessage: ChatMessage = {
      id: `message-${++nextMessageId.current}`,
      role: "assistant",
      content: DEMO_ASSISTANT_REPLY,
    }

    setMessages((current) => [
      ...current,
      userMessage,
      assistantMessage,
    ])
    setDraft("")
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    sendMessage(draft)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault()
      sendMessage(draft)
    }
  }

  function applyStarterPrompt(prompt: string) {
    setDraft(prompt)
    textareaRef.current?.focus()
  }

  return (
    <>
      <ScrollArea ref={scrollAreaRef} className="min-h-0 flex-1">
        <div className="flex min-h-full flex-col">
          {messages.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 px-5 py-8 text-center">
              <div className="flex size-11 items-center justify-center rounded-xl bg-ai/10 text-ai-text">
                <Bot className="size-5" aria-hidden />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-copy">
                  How can Ghost AI help?
                </p>
                <p className="text-xs leading-relaxed text-copy-muted">
                  Describe your system and Ghost AI will help shape the
                  architecture.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => applyStarterPrompt(prompt)}
                    className="rounded-full bg-subtle px-3 py-1.5 text-xs font-medium text-ai-text transition-colors hover:bg-elevated focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          <div
            role="log"
            aria-live="polite"
            aria-atomic="false"
            aria-label="Chat messages"
            className={cn(
              "flex flex-col gap-3",
              messages.length > 0 && "p-4"
            )}
          >
            {messages.map((message) => (
              <div
                key={message.id}
                className={cn(
                  "flex",
                  message.role === "user" ? "justify-end" : "justify-start"
                )}
              >
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-relaxed break-words whitespace-pre-wrap",
                    message.role === "user"
                      ? "border-2 border-brand/50 bg-brand-dim text-copy"
                      : "border border-line bg-elevated text-ai-text"
                  )}
                >
                  {message.content}
                </div>
              </div>
            ))}
          </div>
        </div>
      </ScrollArea>

      <form
        onSubmit={handleSubmit}
        className="shrink-0 border-t border-line p-3"
      >
        <div className="flex items-end gap-2">
          <label htmlFor="ai-chat-input" className="sr-only">
            Message Ghost AI
          </label>
          <Textarea
            ref={textareaRef}
            id="ai-chat-input"
            rows={1}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask Ghost AI about your architecture..."
            className="field-sizing-fixed max-h-[160px] min-h-[72px] resize-none overflow-y-hidden border-line bg-elevated text-sm text-copy placeholder:text-copy-muted focus-visible:border-brand focus-visible:ring-brand/30"
          />
          <Button
            type="submit"
            disabled={!draft.trim()}
            aria-label="Send message"
            className="h-9 shrink-0 bg-brand px-3 text-white hover:bg-brand/90"
          >
            <SendHorizontal aria-hidden />
            <span>Send</span>
          </Button>
        </div>
      </form>
    </>
  )
}
