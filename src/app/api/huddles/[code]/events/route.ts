/**
 * GET /api/huddles/[code]/events — Server-Sent Events stream for signaling.
 * Each peer opens a persistent SSE connection to receive signaling messages
 * (offers, answers, ICE candidates, peer join/leave notifications).
 *
 * The peerId is passed as a query parameter to identify the subscriber.
 * A heartbeat comment is sent every 15s to keep the connection alive.
 */

export const dynamic = "force-dynamic";

import type { NextRequest } from "next/server";
import { SSE_HEARTBEAT_INTERVAL_MS } from "@/constants/signaling";
import { isValidHuddleCode } from "@/lib/generate-code";
import {
  broadcastToPeers,
  registerSseController,
  roomExists,
  unregisterSseController,
} from "@/lib/room-store";
import type { HuddleCode, PeerId } from "@/types";

type RouteParams = { params: Promise<{ code: string }> };

export async function GET(request: NextRequest, { params }: RouteParams) {
  const { code } = await params;
  const peerId = request.nextUrl.searchParams.get("peerId");

  if (!isValidHuddleCode(code)) {
    return new Response("Invalid huddle code", { status: 400 });
  }

  if (!peerId) {
    return new Response("Missing peerId query parameter", { status: 400 });
  }

  if (!roomExists(code)) {
    return new Response("Huddle not found", { status: 404 });
  }

  const huddleCode = code as HuddleCode;
  const peerIdTyped = peerId as PeerId;
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const result = registerSseController(huddleCode, peerIdTyped, controller);

      if (!result.ok) {
        const errorEvent = `event: error\ndata: ${JSON.stringify({ message: result.error.message })}\n\n`;
        controller.enqueue(encoder.encode(errorEvent));
        controller.close();
        return;
      }

      // Confirm connection to the client
      controller.enqueue(
        encoder.encode(
          `event: connected\ndata: ${JSON.stringify({ peerId })}\n\n`,
        ),
      );

      // Only notify the EXISTING peer that a new peer has connected.
      // The new peer stays passive and waits for an incoming offer.
      broadcastToPeers(huddleCode, peerIdTyped, "peer-joined", {
        peerId: peerIdTyped,
      });

      // Heartbeat to prevent proxy/load-balancer timeouts
      const heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(": heartbeat\n\n"));
        } catch {
          clearInterval(heartbeat);
        }
      }, SSE_HEARTBEAT_INTERVAL_MS);

      // Cleanup when the client disconnects
      request.signal.addEventListener("abort", () => {
        clearInterval(heartbeat);
        unregisterSseController(huddleCode, peerIdTyped);
        try {
          controller.close();
        } catch {
          // Already closed
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
