/**
 * Audio boost pipeline using Web Audio API.
 * Routes a remote MediaStream's audio through GainNode + DynamicsCompressor
 * to amplify incoming audio beyond the default browser volume.
 */

export interface AudioBoostPipeline {
  readonly setGain: (value: number) => void;
  readonly getGain: () => number;
  readonly cleanup: () => void;
}

const DEFAULT_GAIN = 1.5;
const MAX_GAIN = 3.0;
const MIN_GAIN = 0.0;

/**
 * Create an audio boost pipeline for a remote stream.
 * Audio flows: source → compressor → gain → speakers.
 * Returns controls to adjust gain and cleanup the pipeline.
 */
export function createAudioBoostPipeline(
  remoteStream: MediaStream,
): AudioBoostPipeline | null {
  const audioTracks = remoteStream.getAudioTracks();
  if (audioTracks.length === 0) return null;

  try {
    const ctx = new AudioContext();
    const source = ctx.createMediaStreamSource(remoteStream);

    // Compressor prevents clipping when gain is high
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -24;
    compressor.knee.value = 30;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.25;

    const gainNode = ctx.createGain();
    gainNode.gain.value = DEFAULT_GAIN;

    // Chain: source → compressor → gain → speakers
    source.connect(compressor);
    compressor.connect(gainNode);
    gainNode.connect(ctx.destination);

    return {
      setGain(value: number) {
        const clamped = Math.max(MIN_GAIN, Math.min(MAX_GAIN, value));
        gainNode.gain.setTargetAtTime(clamped, ctx.currentTime, 0.015);
      },
      getGain() {
        return gainNode.gain.value;
      },
      cleanup() {
        try {
          source.disconnect();
          compressor.disconnect();
          gainNode.disconnect();
          void ctx.close();
        } catch {
          // Already cleaned up
        }
      },
    };
  } catch {
    return null;
  }
}
