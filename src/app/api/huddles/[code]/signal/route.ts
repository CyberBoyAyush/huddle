/**
 * POST /api/huddles/[code]/signal — Forward WebRTC signaling messages.
 * Receives offers, answers, ICE candidates, leave notifications, and media state
 * from one peer and forwards them to the other peer via their SSE connection.
 */

import { type NextRequest, NextResponse } from "next/server";
import { SSE_EVENTS } from "@/constants/signaling";
import { isValidHuddleCode } from "@/lib/generate-code";
import { broadcastToPeers, leaveRoom, roomExists } from "@/lib/room-store";
import { isClientSignal } from "@/lib/utils/type-guards";
import type { ClientSignal, HuddleCode } from "@/types";

type RouteParams = { params: Promise<{ code: string }> };

export async function POST(request: NextRequest, { params }: RouteParams) {
  const { code } = await params;

  if (!isValidHuddleCode(code)) {
    return NextResponse.json({ error: "Invalid huddle code" }, { status: 400 });
  }

  if (!roomExists(code)) {
    return NextResponse.json({ error: "Huddle not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!isClientSignal(body)) {
    return NextResponse.json(
      { error: "Invalid signal message format" },
      { status: 400 },
    );
  }

  const signal = body as ClientSignal;
  const huddleCode = code as HuddleCode;

  switch (signal.type) {
    case "offer":
      broadcastToPeers(huddleCode, signal.peerId, SSE_EVENTS.OFFER, {
        sdp: signal.sdp,
      });
      break;

    case "answer":
      broadcastToPeers(huddleCode, signal.peerId, SSE_EVENTS.ANSWER, {
        sdp: signal.sdp,
      });
      break;

    case "ice-candidate":
      broadcastToPeers(huddleCode, signal.peerId, SSE_EVENTS.ICE_CANDIDATE, {
        candidate: signal.candidate,
      });
      break;

    case "leave":
      broadcastToPeers(huddleCode, signal.peerId, SSE_EVENTS.PEER_LEFT, {
        peerId: signal.peerId,
      });
      leaveRoom(huddleCode, signal.peerId);
      break;

    case "media-state":
      broadcastToPeers(huddleCode, signal.peerId, SSE_EVENTS.MEDIA_STATE, {
        audio: signal.audio,
        video: signal.video,
      });
      break;
  }

  return NextResponse.json({ ok: true });
}
