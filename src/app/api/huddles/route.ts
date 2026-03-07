/**
 * POST /api/huddles — Create a new huddle room.
 * Returns the generated word-based room code and a peer ID for the creator.
 * No authentication required — rooms are ephemeral and public.
 */

import { NextResponse } from "next/server";
import { createRoom, joinRoom } from "@/lib/room-store";
import type { HuddleCode, PeerId } from "@/types";

export async function POST() {
  const code: HuddleCode = createRoom();
  const peerId = crypto.randomUUID() as PeerId;

  const result = joinRoom(code, peerId);

  if (!result.ok) {
    return NextResponse.json({ error: result.error.message }, { status: 500 });
  }

  return NextResponse.json({
    code,
    peerId,
    role: result.value.role,
  });
}
