/* Mic capture for the live voice agent: resamples to 16 kHz mono PCM16 and posts ~32 ms frames. */
class Pcm16k extends AudioWorkletProcessor {
  constructor() {
    super();
    this.ratio = sampleRate / 16000;
    this.pos = 0;
    this.buf = new Int16Array(512);
    this.n = 0;
  }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (!ch) return true;
    let p = this.pos;
    while (p < ch.length) {
      const i = Math.floor(p);
      const f = p - i;
      const a = ch[i];
      const b = i + 1 < ch.length ? ch[i + 1] : a;
      const v = a + (b - a) * f;
      this.buf[this.n++] = Math.max(-1, Math.min(1, v)) * 32767;
      if (this.n === 512) {
        const out = this.buf.buffer.slice(0);
        this.port.postMessage(out, [out]);
        this.n = 0;
      }
      p += this.ratio;
    }
    this.pos = p - ch.length;
    return true;
  }
}
registerProcessor("pcm16k", Pcm16k);
