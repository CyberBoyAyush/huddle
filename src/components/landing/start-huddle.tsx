/**
 * "Start a Huddle" card component for the landing page.
 * Creates a new huddle room via API and redirects to the room page.
 * Shows a loading state while the room is being created.
 */

"use client";

import { Video } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";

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

      // Store peer info in sessionStorage for the room page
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
    <div className="flex flex-col items-center gap-4 rounded-xl border border-border bg-surface p-8 shadow-xs transition-shadow hover:shadow-sm">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-light">
        <Video className="h-6 w-6 text-accent" />
      </div>

      <div className="text-center">
        <h2 className="text-lg font-semibold text-text-primary">
          Start a Huddle
        </h2>
        <p className="mt-1 text-sm text-text-secondary">
          Create a new room and invite someone to join
        </p>
      </div>

      <Button
        onClick={handleCreate}
        isLoading={isCreating}
        size="lg"
        className="w-full"
      >
        Create Room
      </Button>

      {error && <p className="text-xs text-danger animate-fade-in">{error}</p>}
    </div>
  );
}
