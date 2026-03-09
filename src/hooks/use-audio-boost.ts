/**
 * React hook for boosting remote audio volume via Web Audio API.
 * Wraps the audio boost pipeline with React lifecycle management.
 * Listens for addtrack events to handle lazy track arrival from WebRTC.
 */

"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { AudioBoostPipeline } from "@/lib/webrtc/audio-boost";
import { createAudioBoostPipeline } from "@/lib/webrtc/audio-boost";

const DEFAULT_GAIN = 1.5;

interface UseAudioBoostReturn {
  readonly gain: number;
  readonly setGain: (value: number) => void;
  readonly isActive: boolean;
}

export function useAudioBoost(
  remoteStream: MediaStream | null,
): UseAudioBoostReturn {
  const [gain, setGainState] = useState(DEFAULT_GAIN);
  const [isActive, setIsActive] = useState(false);
  const pipelineRef = useRef<AudioBoostPipeline | null>(null);
  const gainRef = useRef(DEFAULT_GAIN);

  useEffect(() => {
    pipelineRef.current?.cleanup();
    pipelineRef.current = null;
    setIsActive(false);

    if (!remoteStream) return;

    /** Try to create the pipeline if audio tracks exist and it isn't already running */
    function tryInit() {
      if (pipelineRef.current) return;
      if (!remoteStream || remoteStream.getAudioTracks().length === 0) return;

      const pipeline = createAudioBoostPipeline(remoteStream);
      pipelineRef.current = pipeline;
      setIsActive(pipeline !== null);

      // Apply the current gain to the newly created pipeline
      if (pipeline) pipeline.setGain(gainRef.current);
    }

    // Attempt now (tracks may already be present)
    tryInit();

    // Remote tracks often arrive after the stream reference is set
    const handleTrackAdded = (e: MediaStreamTrackEvent) => {
      if (e.track.kind === "audio") tryInit();
    };
    remoteStream.addEventListener("addtrack", handleTrackAdded);

    return () => {
      remoteStream.removeEventListener("addtrack", handleTrackAdded);
      pipelineRef.current?.cleanup();
      pipelineRef.current = null;
      setIsActive(false);
    };
  }, [remoteStream]);

  const setGain = useCallback((value: number) => {
    gainRef.current = value;
    setGainState(value);
    pipelineRef.current?.setGain(value);
  }, []);

  return {
    gain,
    setGain,
    isActive,
  };
}
