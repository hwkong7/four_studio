// 촬영 소리. 소리 파일 없이 Web Audio로 직접 만든다.
// AudioContext는 브라우저마다 만들 수 있는 개수가 정해져 있어서 하나만 만들어 같이 쓴다.
let context: AudioContext | null = null

function getContext() {
  if (!context) context = new AudioContext()
  // 사용자가 버튼을 누르기 전에 만들어졌으면 멈춰 있을 수 있어서 깨운다.
  if (context.state === 'suspended') void context.resume().catch(() => undefined)
  return context
}

// 카운트다운 숫자가 바뀔 때마다 짧게 "삑"
export function playBeep() {
  try {
    const ctx = getContext()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = 880 // 높은 음
    gain.gain.value = 0.2 // 셔터보다 작게
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.1) // 0.1초만
  } catch {
    // 소리를 못 내도 촬영은 그대로 한다.
  }
}

// 찍는 순간 "찰칵". 점점 작아지는 잡음을 0.08초 동안 낸다.
export function playShutter() {
  try {
    const ctx = getContext()
    const length = Math.floor(ctx.sampleRate * 0.08)
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length)
    }
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.connect(ctx.destination)
    source.start()
  } catch {
    // 소리를 못 내도 촬영은 그대로 한다.
  }
}
