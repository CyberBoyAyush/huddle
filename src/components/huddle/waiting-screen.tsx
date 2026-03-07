/**
 * Waiting screen shown when the user is alone in the huddle.
 * Displays the room code prominently and a copy link action
 * to help the user invite their peer.
 */

"use client";

import { Check, Copy, Loader2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";

interface WaitingScreenProps {
  code: string;
  onCopyLink: () => Promise<boolean>;
}

export function WaitingScreen({ code, onCopyLink }: WaitingScreenProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const success = await onCopyLink();
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  }

  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center bg-video-bg/95">
      <div className="flex max-w-sm flex-col items-center gap-6 px-6 text-center animate-fade-in">
        {/* Pulse indicator */}
        <div className="relative flex h-16 w-16 items-center justify-center">
          <div className="absolute h-16 w-16 rounded-full bg-accent/20 animate-ping" />
          <Loader2 className="h-8 w-8 text-accent animate-spin" />
        </div>

        <div>
          <h2 className="text-xl font-semibold text-white">
            Waiting for someone to join
          </h2>
          <p className="mt-2 text-sm text-white/60">
            Share this code with the person you want to call
          </p>
        </div>

        {/* Room code display */}
        <div className="w-full rounded-xl border border-white/10 bg-white/5 px-5 py-3">
          <p className="font-mono text-lg font-medium tracking-wider text-white">
            {code}
          </p>
        </div>

        {/* Copy link button */}
        <Button
          onClick={handleCopy}
          variant="ghost"
          size="lg"
          className="border border-white/20 text-white hover:bg-white/10 hover:text-white"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4" />
              Link copied!
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" />
              Copy invite link
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
