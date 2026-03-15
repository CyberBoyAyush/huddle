/**
 * Huddle room page — the main video call interface.
 * Reads peer session info from sessionStorage and orchestrates
 * the WebRTC call through the useHuddleRoom hook.
 *
 * If no session info is found, the user is redirected to join flow.
 */

"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { ControlsBar } from "@/components/huddle/controls-bar";
import { HuddleHeader } from "@/components/huddle/huddle-header";
import { LocalPreview } from "@/components/huddle/local-preview";
import { PeerStatus } from "@/components/huddle/peer-status";
import { VideoPlayer } from "@/components/huddle/video-player";
import { WaitingScreen } from "@/components/huddle/waiting-screen";
import { useHuddleRoom } from "@/hooks/use-huddle-room";
import type { PeerId } from "@/types";

interface SessionInfo {
  peerId: string;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Read or create a stable peerId for this huddle in sessionStorage */
function getOrCreatePeerId(code: string): PeerId {
  const stored = sessionStorage.getItem(`huddle:${code}`);
  if (stored) {
    try {
      const parsed: unknown = JSON.parse(stored);
      if (
        typeof parsed === "object" &&
        parsed !== null &&
        "peerId" in parsed &&
        typeof (parsed as Record<string, unknown>).peerId === "string"
      ) {
        const id = (parsed as SessionInfo).peerId;
        if (UUID_RE.test(id)) return id as PeerId;
      }
    } catch {
      // Corrupted storage — fall through to generate new id
    }
  }

  const peerId = crypto.randomUUID() as PeerId;
  sessionStorage.setItem(`huddle:${code}`, JSON.stringify({ peerId }));
  return peerId;
}

/** Read stored session or attempt to join via API for link-based joins */
function useSessionInfo(code: string) {
  const [session, setSession] = useState<{
    peerId: PeerId;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function init() {
      try {
        const peerId = getOrCreatePeerId(code);

        const response = await fetch(`/api/huddles/${code}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ peerId }),
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        if (response.status === 404) {
          setError("This huddle doesn't exist or has expired.");
          setIsLoading(false);
          return;
        }

        if (response.status === 409) {
          setError("This huddle is already full.");
          setIsLoading(false);
          return;
        }

        if (!response.ok) {
          throw new Error("Failed to join huddle");
        }

        const data = (await response.json()) as SessionInfo;
        sessionStorage.setItem(`huddle:${code}`, JSON.stringify(data));
        setSession({ peerId: data.peerId as PeerId });
      } catch {
        if (controller.signal.aborted) return;
        setError("Failed to join this huddle. Please try again.");
      }

      if (!controller.signal.aborted) {
        setIsLoading(false);
      }
    }

    init();
    return () => controller.abort();
  }, [code]);

  return { session, isLoading, error };
}

export default function HuddlePage() {
  const params = useParams<{ code: string }>();
  const code = params.code;

  const { session, isLoading, error: sessionError } = useSessionInfo(code);

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (sessionError || !session) {
    return (
      <ErrorScreen message={sessionError || "Unable to join this huddle."} />
    );
  }

  return <HuddleRoom code={code} peerId={session.peerId} />;
}

/** The actual huddle room once session info is resolved */
function HuddleRoom({ code, peerId }: { code: string; peerId: PeerId }) {
  const router = useRouter();
  const [isLocalPrimary, setIsLocalPrimary] = useState(false);

  const huddle = useHuddleRoom({ huddleCode: code, peerId });

  const handleLeave = useCallback(() => {
    huddle.leaveHuddle();
    router.push("/");
  }, [huddle.leaveHuddle, router]);

  const handleSwapVideos = useCallback(() => {
    if (!huddle.localStream) return;
    setIsLocalPrimary((current) => !current);
  }, [huddle.localStream]);

  const mainStream = isLocalPrimary ? huddle.localStream : huddle.remoteStream;
  const mainLabel = isLocalPrimary
    ? "You"
    : huddle.hasPeer
      ? "Peer"
      : undefined;
  const mainMirrored = isLocalPrimary;
  // Mute local audio always; mute remote audio on video element when AudioContext handles it
  const mainAudioMuted = isLocalPrimary || huddle.isAudioBoostActive;

  const previewStream = isLocalPrimary
    ? huddle.remoteStream
    : huddle.localStream;
  const previewLabel = isLocalPrimary
    ? huddle.hasPeer
      ? "Peer"
      : undefined
    : "You";
  const previewMirrored = !isLocalPrimary;
  const previewAudioMuted = !isLocalPrimary || huddle.isAudioBoostActive;
  const previewVideoMuted = isLocalPrimary
    ? !huddle.remoteMediaState.video
    : huddle.isVideoMuted;

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-video-bg">
      {/* Header */}
      <HuddleHeader code={code} connectionState={huddle.connectionState} />

      {/* Main video (full screen) */}
      <VideoPlayer
        stream={mainStream}
        className="h-full w-full"
        label={mainLabel}
        mirrored={mainMirrored}
        audioMuted={mainAudioMuted}
        isInteractive={!!huddle.localStream}
        onClick={handleSwapVideos}
      />

      {/* Remote peer status indicators */}
      {huddle.hasPeer && !isLocalPrimary && (
        <PeerStatus mediaState={huddle.remoteMediaState} />
      )}

      {/* Secondary video preview (PiP) */}
      {previewStream && (
        <LocalPreview
          stream={previewStream}
          isVideoMuted={previewVideoMuted}
          audioMuted={previewAudioMuted}
          mirrored={previewMirrored}
          label={previewLabel}
          onClick={handleSwapVideos}
          overlay={
            huddle.hasPeer && isLocalPrimary ? (
              <PeerStatus
                mediaState={huddle.remoteMediaState}
                className="top-3 left-3"
              />
            ) : undefined
          }
        />
      )}

      {/* Waiting screen overlay */}
      {huddle.isWaiting && (
        <WaitingScreen code={code} onCopyLink={huddle.copyInviteLink} />
      )}

      {/* Error banner */}
      {huddle.error && (
        <div className="absolute top-16 left-1/2 z-30 -translate-x-1/2 animate-slide-up">
          <div className="rounded-lg bg-danger-light px-4 py-2 text-sm font-medium text-danger shadow-md">
            {huddle.error}
          </div>
        </div>
      )}

      {/* Controls */}
      <ControlsBar
        isAudioMuted={huddle.isAudioMuted}
        isVideoMuted={huddle.isVideoMuted}
        onToggleAudio={huddle.toggleAudio}
        onToggleVideo={huddle.toggleVideo}
        onLeave={handleLeave}
        onCopyLink={huddle.copyInviteLink}
        remoteGain={huddle.remoteGain}
        onGainChange={huddle.setRemoteGain}
        cameras={huddle.cameras}
        microphones={huddle.microphones}
        selectedCameraId={huddle.selectedCameraId}
        selectedMicId={huddle.selectedMicId}
        onSwitchCamera={huddle.switchCamera}
        onSwitchMicrophone={huddle.switchMicrophone}
      />
    </div>
  );
}

function LoadingScreen() {
  return (
    <div className="flex h-dvh items-center justify-center bg-video-bg">
      <div className="flex flex-col items-center gap-4">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-white" />
        <p className="text-sm text-white/60">Joining huddle...</p>
      </div>
    </div>
  );
}

function ErrorScreen({ message }: { message: string }) {
  const router = useRouter();

  return (
    <div className="flex h-dvh items-center justify-center bg-surface-secondary">
      <div className="flex max-w-sm flex-col items-center gap-4 px-6 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-danger-light">
          <span className="text-2xl">!</span>
        </div>
        <h2 className="text-lg font-semibold text-text-primary">{message}</h2>
        <button
          type="button"
          onClick={() => router.push("/")}
          className="text-sm font-medium text-accent hover:text-accent-hover transition-colors cursor-pointer"
        >
          Back to home
        </button>
      </div>
    </div>
  );
}
