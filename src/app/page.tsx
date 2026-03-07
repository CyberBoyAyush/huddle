/**
 * Landing page — the entry point of the Huddle application.
 * Presents two clear actions: start a new huddle or join an existing one.
 * Minimal, Notion-inspired design with professional polish.
 */

import { Globe, Lock, MonitorSmartphone, Zap } from "lucide-react";
import { JoinHuddle } from "@/components/landing/join-huddle";
import { StartHuddle } from "@/components/landing/start-huddle";

export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      {/* Navigation */}
      <nav className="sticky top-0 z-20 border-b border-border/60 bg-surface/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3.5 lg:px-8">
          <div className="flex items-center gap-2.5">
            <HuddleLogo />
            <span className="text-[17px] font-semibold tracking-tight text-text-primary">
              Huddle
            </span>
          </div>

          <div className="hidden items-center gap-1.5 rounded-full border border-border bg-surface-secondary px-3 py-1.5 sm:flex">
            <Lock className="h-3 w-3 text-text-tertiary" />
            <span className="text-xs font-medium text-text-tertiary">
              Peer-to-peer encrypted
            </span>
          </div>
        </div>
      </nav>

      {/* Hero + Main */}
      <main className="flex flex-1 flex-col">
        {/* Hero section */}
        <section className="relative overflow-hidden px-6 pt-20 pb-16 sm:pt-28 sm:pb-20 lg:px-8 lg:pt-36 lg:pb-24">
          {/* Subtle background decoration */}
          <div className="pointer-events-none absolute inset-0 flex items-start justify-center">
            <div className="h-[500px] w-[500px] -translate-y-1/2 rounded-full bg-accent/[0.03] blur-3xl" />
          </div>

          <div className="relative mx-auto max-w-3xl text-center animate-fade-in">
            <h1 className="text-4xl font-bold leading-[1.1] tracking-tight text-text-primary sm:text-5xl lg:text-6xl">
              Video calls,{" "}
              <span className="text-text-secondary">without the fuss.</span>
            </h1>

            <p className="mx-auto mt-5 max-w-lg text-base leading-relaxed text-text-secondary sm:mt-6 sm:text-lg">
              Start a 1-on-1 video huddle in seconds. No accounts, no downloads.
              Just share a code and connect.
            </p>
          </div>
        </section>

        {/* Action cards */}
        <section className="px-6 pb-20 sm:pb-24 lg:px-8 animate-fade-in-up-delay">
          <div className="mx-auto grid max-w-3xl gap-5 sm:grid-cols-2">
            <StartHuddle />
            <JoinHuddle />
          </div>
        </section>

        {/* Features / How it works */}
        <section className="border-t border-border/60 bg-surface-secondary px-6 py-20 sm:py-24 lg:px-8 animate-fade-in-up-delay-2">
          <div className="mx-auto max-w-3xl">
            <p className="mb-10 text-center text-xs font-semibold uppercase tracking-[0.2em] text-text-tertiary sm:mb-12">
              How it works
            </p>

            <div className="grid gap-8 sm:grid-cols-3 sm:gap-6">
              <Step
                number={1}
                title="Create a room"
                description='Click "Start a Huddle" to generate a unique word-based code'
              />
              <Step
                number={2}
                title="Share the code"
                description="Send the three-word code to the person you want to call"
              />
              <Step
                number={3}
                title="Start talking"
                description="Once they join, you're connected directly — peer-to-peer"
              />
            </div>
          </div>
        </section>

        {/* Trust indicators */}
        <section className="border-t border-border/60 px-6 py-14 sm:py-16 lg:px-8 animate-fade-in-up-delay-3">
          <div className="mx-auto flex max-w-3xl flex-col items-center gap-8 sm:flex-row sm:justify-center sm:gap-12">
            <TrustItem icon={Lock} text="End-to-end encrypted" />
            <TrustItem icon={Zap} text="No sign-up required" />
            <TrustItem icon={Globe} text="Works in any browser" />
            <TrustItem icon={MonitorSmartphone} text="Desktop & mobile" />
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/60 px-6 py-6 lg:px-8">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-2 sm:flex-row sm:justify-between">
          <div className="flex items-center gap-2">
            <HuddleLogo size="sm" />
            <span className="text-sm font-medium text-text-tertiary">
              Huddle
            </span>
          </div>
          <p className="text-center text-xs text-text-tertiary">
            Built with WebRTC. Video and audio stay between you and your peer
            &mdash; never through our servers.
          </p>
        </div>
      </footer>
    </div>
  );
}

/** Custom logo mark — two overlapping rounded shapes representing P2P connection */
function HuddleLogo({ size = "md" }: { size?: "sm" | "md" }) {
  const dim = size === "sm" ? "h-5 w-5" : "h-7 w-7";

  return (
    <div
      className={`${dim} flex items-center justify-center rounded-lg bg-text-primary`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5"}
        aria-hidden="true"
      >
        <rect
          x="2"
          y="4"
          width="12"
          height="10"
          rx="2.5"
          fill="white"
          opacity="0.9"
        />
        <rect
          x="10"
          y="10"
          width="12"
          height="10"
          rx="2.5"
          fill="white"
          opacity="0.55"
        />
      </svg>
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
    <div className="flex flex-col items-center gap-3 text-center">
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface text-xs font-semibold text-text-secondary shadow-sm ring-1 ring-border">
        {number}
      </span>
      <h3 className="text-sm font-semibold text-text-primary">{title}</h3>
      <p className="max-w-[220px] text-[13px] leading-relaxed text-text-secondary">
        {description}
      </p>
    </div>
  );
}

function TrustItem({
  icon: Icon,
  text,
}: {
  icon: React.ComponentType<{ className?: string }>;
  text: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <Icon className="h-3.5 w-3.5 text-text-tertiary" />
      <span className="text-xs font-medium text-text-secondary">{text}</span>
    </div>
  );
}
