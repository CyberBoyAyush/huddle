/**
 * GET /api/huddles/[code] — Retrieve huddle room information.
 * POST /api/huddles/[code] — Join an existing huddle room.
 * Used by the join flow to verify a room exists and to register as a peer.
 */

import { type NextRequest, NextResponse } from "next/server";
import { isValidHuddleCode } from "@/lib/generate-code";
import { getRoomInfo, joinRoom } from "@/lib/room-store";
import type { HuddleCode, PeerId } from "@/types";

type RouteParams = { params: Promise<{ code: string }> };

function isValidPeerId(value: string): value is PeerId {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

export async function GET(_request: NextRequest, { params }: RouteParams) {
  const { code } = await params;

  if (!isValidHuddleCode(code)) {
    return NextResponse.json(
      { error: "Invalid huddle code format" },
      { status: 400 },
    );
  }

  const result = getRoomInfo(code);

  if (!result.ok) {
    return NextResponse.json({ error: result.error.message }, { status: 404 });
  }

  return NextResponse.json(result.value);
}

export async function POST(_request: NextRequest, { params }: RouteParams) {
  const { code } = await params;

  if (!isValidHuddleCode(code)) {
    return NextResponse.json(
      { error: "Invalid huddle code format" },
      { status: 400 },
    );
  }

  let peerId = crypto.randomUUID() as PeerId;

  try {
    const body = (await _request.json()) as { peerId?: string };
    if (typeof body.peerId === "string" && body.peerId.length > 0) {
      if (!isValidPeerId(body.peerId)) {
        return NextResponse.json(
          { error: "Invalid peer id format" },
          { status: 400 },
        );
      }

      peerId = body.peerId as PeerId;
    }
  } catch {
    // No JSON body is fine — create a fresh peer id.
  }

  const result = joinRoom(code as HuddleCode, peerId);

  if (!result.ok) {
    const status = result.error.code === "HUDDLE_NOT_FOUND" ? 404 : 409;
    return NextResponse.json(
      { error: result.error.message, code: result.error.code },
      { status },
    );
  }

  return NextResponse.json({
    code,
    peerId,
    role: result.value.role,
  });
}
