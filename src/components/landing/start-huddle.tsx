/**
 * "Start a Huddle" card component for the landing page.
 * Creates a new huddle room via API and redirects to the room page.
 * Primary action card with dark styling.
 */

"use client";

import { ArrowRight, Video } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function StartHuddle() {
  const router = useRouter();
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate() {
    setIsCreating(true);
    setError(null);

    try {
      const response = await fetch("/api/huddles", { method: "POST" });

      if (!response.ok) {
        throw new Error("Failed to create huddle");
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
      setIsCreating(false);
    }
  }

  return (
    <div className="group flex flex-col justify-between rounded-2xl bg-text-primary p-7 shadow-md transition-all duration-200 hover:shadow-lg sm:p-8">
      <div>
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10">
          <Video className="h-5 w-5 text-white/80" />
        </div>

        <h2 className="mt-5 text-lg font-semibold text-white">
          Start a Huddle
        </h2>
        <p className="mt-1.5 text-[13px] leading-relaxed text-white/45">
          Create a new room and share the code with someone to start a
          peer-to-peer video call instantly.
        </p>
      </div>

      <div className="mt-7">
        <button
          type="button"
          onClick={handleCreate}
          disabled={isCreating}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-text-primary transition-all duration-150 hover:bg-white/90 active:bg-white/80 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isCreating ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-text-primary border-t-transparent" />
          ) : (
            <>
              Create Room
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </>
          )}
        </button>

        {error && (
          <p className="mt-3 text-center text-xs text-danger-light animate-fade-in">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
