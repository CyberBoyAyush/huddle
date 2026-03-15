/**
 * "Join a Huddle" card component for the landing page.
 * Accepts a huddle code input, validates it exists via API,
 * and redirects to the room page on success.
 */

"use client";

import { LogIn, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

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
      const UUID_RE =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      let storedPeerId: string | null = null;
      const stored = sessionStorage.getItem(`huddle:${trimmed}`);
      if (stored) {
        try {
          const id = (JSON.parse(stored) as { peerId?: string }).peerId ?? null;
          if (id && UUID_RE.test(id)) storedPeerId = id;
        } catch {
          // Corrupted storage — generate fresh id
        }
      }

      const peerId = storedPeerId ?? crypto.randomUUID();
      sessionStorage.setItem(`huddle:${trimmed}`, JSON.stringify({ peerId }));

      const response = await fetch(`/api/huddles/${trimmed}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ peerId }),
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
    <div className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-7 shadow-card transition-all duration-200 hover:shadow-card-hover sm:p-8">
      <div>
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface-tertiary">
          <Users className="h-5 w-5 text-text-secondary" />
        </div>

        <h2 className="mt-5 text-lg font-semibold text-text-primary">
          Join a Huddle
        </h2>
        <p className="mt-1.5 text-[13px] leading-relaxed text-text-tertiary">
          Enter the three-word code shared with you to join an existing room.
        </p>
      </div>

      <div className="mt-7 flex flex-col gap-3">
        <input
          type="text"
          placeholder="e.g. brave-coral-falcon"
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            setError(null);
          }}
          onKeyDown={handleKeyDown}
          className="w-full rounded-xl border border-border bg-surface-secondary px-4 py-3 text-center font-mono text-sm tracking-wide text-text-primary placeholder:text-text-tertiary/60 transition-colors duration-150 hover:border-border-strong focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/10"
        />

        <button
          type="button"
          onClick={handleJoin}
          disabled={isJoining}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-border bg-surface px-5 py-3 text-sm font-semibold text-text-primary transition-all duration-150 hover:bg-surface-hover active:bg-surface-active disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isJoining ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-text-primary border-t-transparent" />
          ) : (
            <>
              <LogIn className="h-4 w-4" />
              Join Room
            </>
          )}
        </button>

        {error && (
          <p className="text-center text-xs text-danger animate-fade-in">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
