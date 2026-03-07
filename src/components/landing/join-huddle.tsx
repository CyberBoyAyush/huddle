/**
 * "Join a Huddle" card component for the landing page.
 * Accepts a huddle code input, validates it exists via API,
 * and redirects to the room page on success.
 */

"use client";

import { Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function JoinHuddle() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [isJoining, setIsJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleJoin() {
    const trimmed = code.trim().toLowerCase();

    if (!trimmed) {
      setError("Please enter a huddle code");
      return;
    }

    setIsJoining(true);
    setError(null);

    try {
      const stored = sessionStorage.getItem(`huddle:${trimmed}`);
      const storedPeerId = stored
        ? ((JSON.parse(stored) as { peerId?: string }).peerId ?? null)
        : null;

      const response = await fetch(`/api/huddles/${trimmed}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(storedPeerId ? { peerId: storedPeerId } : {}),
      });

      if (response.status === 404) {
        setError("Huddle not found. Check the code and try again.");
        setIsJoining(false);
        return;
      }

      if (response.status === 409) {
        setError("This huddle is already full.");
        setIsJoining(false);
        return;
      }

      if (!response.ok) {
        throw new Error("Failed to join huddle");
      }

      const data = (await response.json()) as {
        code: string;
        peerId: string;
        role: string;
      };

      sessionStorage.setItem(
        `huddle:${data.code}`,
        JSON.stringify({ peerId: data.peerId, role: data.role }),
      );

      router.push(`/huddle/${data.code}`);
    } catch {
      setError("Something went wrong. Please try again.");
      setIsJoining(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter") {
      handleJoin();
    }
  }

  return (
    <div className="flex flex-col items-center gap-4 rounded-xl border border-border bg-surface p-8 shadow-xs transition-shadow hover:shadow-sm">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-success-light">
        <Users className="h-6 w-6 text-success" />
      </div>

      <div className="text-center">
        <h2 className="text-lg font-semibold text-text-primary">
          Join a Huddle
        </h2>
        <p className="mt-1 text-sm text-text-secondary">
          Enter the code shared with you to join
        </p>
      </div>

      <div className="flex w-full flex-col gap-3">
        <Input
          placeholder="e.g. brave-coral-falcon"
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            setError(null);
          }}
          onKeyDown={handleKeyDown}
          error={error ?? undefined}
          className="text-center font-mono tracking-wide"
        />

        <Button
          onClick={handleJoin}
          isLoading={isJoining}
          size="lg"
          variant="ghost"
          className="w-full border border-border"
        >
          Join Room
        </Button>
      </div>
    </div>
  );
}
