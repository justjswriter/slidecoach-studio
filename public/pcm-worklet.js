// Forwards each 128-frame mono block to the main thread. The AudioContext runs at 16 kHz,
// so the block count is also the shared session clock (samples / 16000).
class PcmTap extends AudioWorkletProcessor {
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch) this.port.postMessage(ch.slice(0));
    return true;
  }
}
registerProcessor("pcm-tap", PcmTap);
