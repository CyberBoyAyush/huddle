/**
 * Landing page — the entry point of the Huddle application.
 * Presents two clear actions: start a new huddle or join an existing one.
 * Designed with a Notion-inspired warm, minimal aesthetic.
 */

import { Zap } from "lucide-react";
import { JoinHuddle } from "@/components/landing/join-huddle";
import { StartHuddle } from "@/components/landing/start-huddle";

export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col bg-surface-secondary">
      {/* Header */}
      <header className="border-b border-border bg-surface/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-4xl items-center gap-2.5 px-6 py-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-text-primary">
            <Zap className="h-4 w-4 text-text-inverse" />
          </div>
          <span className="text-lg font-semibold tracking-tight text-text-primary">
            Huddle
          </span>
        </div>
      </header>

      {/* Main content */}
      <main className="flex flex-1 items-center justify-center px-6 py-16">
        <div className="w-full max-w-2xl animate-fade-in">
          {/* Hero */}
          <div className="mb-12 text-center">
            <h1 className="text-3xl font-bold tracking-tight text-text-primary sm:text-4xl">
              Video calls,
              <br />
              <span className="text-text-secondary">without the fuss.</span>
            </h1>
            <p className="mx-auto mt-4 max-w-md text-base text-text-secondary leading-relaxed">
              Start a 1-on-1 video huddle in seconds. No accounts, no downloads.
              Just share a code and connect.
            </p>
          </div>

          {/* Action cards */}
          <div className="grid gap-6 sm:grid-cols-2">
            <StartHuddle />
            <JoinHuddle />
          </div>

          {/* How it works */}
          <div className="mt-16 animate-slide-up">
            <h3 className="mb-6 text-center text-xs font-semibold uppercase tracking-widest text-text-tertiary">
              How it works
            </h3>
            <div className="grid gap-6 sm:grid-cols-3">
              <Step
                number={1}
                title="Create a room"
                description="Click &ldquo;Create Room&rdquo; to generate a unique code"
              />
              <Step
                number={2}
                title="Share the code"
                description="Send the word-based code to your friend"
              />
              <Step
                number={3}
                title="Start talking"
                description="Once they join, you&rsquo;re connected peer-to-peer"
              />
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-surface/80 py-4">
        <p className="text-center text-xs text-text-tertiary">
          Built with WebRTC. Video and audio stay between you and your peer
          &mdash; never through our servers.
        </p>
      </footer>
    </div>
  );
}

function Step({
  number,
  title,
  description,
}: {
  number: number;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-active text-xs font-semibold text-text-secondary">
        {number}
      </span>
      <h4 className="text-sm font-medium text-text-primary">{title}</h4>
      <p className="text-xs text-text-secondary leading-relaxed">
        {description}
      </p>
    </div>
  );
}
