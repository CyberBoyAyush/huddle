/**
 * WebRTC configuration constants.
 * Defines ICE server configuration, connection timeouts,
 * and media constraints used throughout the WebRTC layer.
 */

/** ICE servers for NAT traversal — STUN for discovery, TURN as relay fallback */
export const ICE_SERVERS: readonly RTCIceServer[] = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
  { urls: "stun:openrelay.metered.ca:80" },
  {
    urls: "turn:openrelay.metered.ca:80",
    username: "openrelayproject",
    credential: "openrelayproject",
  },
  {
    urls: "turn:openrelay.metered.ca:443",
    username: "openrelayproject",
    credential: "openrelayproject",
  },
  {
    urls: "turn:openrelay.metered.ca:443?transport=tcp",
    username: "openrelayproject",
    credential: "openrelayproject",
  },
  {
    urls: "turns:openrelay.metered.ca:443?transport=tcp",
    username: "openrelayproject",
    credential: "openrelayproject",
  },
] as const;

/** Default RTCPeerConnection configuration */
export const PEER_CONNECTION_CONFIG: RTCConfiguration = {
  iceServers: [...ICE_SERVERS],
  bundlePolicy: "max-bundle",
  rtcpMuxPolicy: "require",
};

/** Timeout (ms) to wait for ICE gathering before giving up */
export const ICE_GATHERING_TIMEOUT_MS = 10_000;

/** Timeout (ms) before treating a "disconnected" state as "failed" */
export const DISCONNECT_TIMEOUT_MS = 5_000;

/** Default media constraints for getUserMedia */
export const DEFAULT_MEDIA_CONSTRAINTS: MediaStreamConstraints = {
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
  },
  video: {
    width: { ideal: 1280 },
    height: { ideal: 720 },
    frameRate: { ideal: 30 },
    facingMode: "user",
  },
};

/** Audio-only fallback constraints when camera is unavailable */
export const AUDIO_ONLY_CONSTRAINTS: MediaStreamConstraints = {
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
  },
  video: false,
};
