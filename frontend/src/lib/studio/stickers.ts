// 네컷 위에 붙이는 스티커 그림. 모두 직접 그린 SVG이고, 그림 좌표는 가로세로 100이다.
// 같은 그림을 두 번 그려서 다이컷 스티커처럼 만든다.
// 아래쪽은 굵은 흰 선과 그림자(흰 테두리), 위쪽은 원래 색과 진한 외곽선.
import type { Sticker } from '../../types/studio'

const line = '#4a3a4f'
const eye = `fill="${line}" stroke="none"`
const cheek = 'fill="#ff9fb5" stroke="none" opacity=".75"'
const shine = 'fill="#fff" stroke="none" opacity=".8"'
const thin = 'fill="none" stroke-width="2.6"'

// 얼굴이 있는 스티커에 쓰는 눈, 볼, 웃는 입
function face(x: number, y: number, gap: number) {
  return `<circle cx="${x - gap}" cy="${y}" r="3.4" ${eye}/><circle cx="${x + gap}" cy="${y}" r="3.4" ${eye}/>` +
    `<ellipse cx="${x - gap - 7}" cy="${y + 7}" rx="4.5" ry="3" ${cheek}/><ellipse cx="${x + gap + 7}" cy="${y + 7}" rx="4.5" ry="3" ${cheek}/>` +
    `<path d="M${x - 4} ${y + 6} Q${x} ${y + 10} ${x + 4} ${y + 6}" ${thin}/>`
}

const art = {
  heart: {
    name: '하트',
    body: '<path fill="#ffb3c7" d="M50 86 C20 66 8 50 8 33 C8 20 18 11 30 11 C39 11 46 16 50 24 C54 16 61 11 70 11 C82 11 92 20 92 33 C92 50 80 66 50 86 Z"/>' +
      `<ellipse cx="26" cy="30" rx="7" ry="4.5" transform="rotate(-35 26 30)" ${shine}/><circle cx="36" cy="21" r="2.6" ${shine}/>`,
  },
  star: {
    name: '웃는 별',
    body: '<path fill="#ffe08a" d="M50 10 L62.3 37 L91.8 40.4 L70 60.5 L75.9 89.6 L50 75 L24.1 89.6 L30 60.5 L8.2 40.4 L37.7 37 Z"/>' + face(50, 52, 8),
  },
  sparkle: {
    name: '반짝이',
    body: '<path fill="#d9c8ff" d="M44 14 C47 40 58 51 84 54 C58 57 47 68 44 94 C41 68 30 57 4 54 C30 51 41 40 44 14 Z"/>' +
      '<path fill="#ffe08a" d="M80 6 C81.5 15 84 17.5 93 19 C84 20.5 81.5 23 80 32 C78.5 23 76 20.5 67 19 C76 17.5 78.5 15 80 6 Z"/>' +
      `<ellipse cx="38" cy="44" rx="2.6" ry="6" ${shine}/>`,
  },
  ribbon: {
    name: '리본',
    body: '<g fill="#ffc2d4"><path d="M45 55 L30 86 L41 82 L46 91 L50 58 Z"/><path d="M55 55 L70 86 L59 82 L54 91 L50 58 Z"/>' +
      '<path d="M46 45 C30 24 8 27 10 46 C12 64 32 63 46 53 Z"/><path d="M54 45 C70 24 92 27 90 46 C88 64 68 63 54 53 Z"/></g>' +
      `<path d="M22 40 Q32 44 40 48" ${thin}/><path d="M78 40 Q68 44 60 48" ${thin}/>` +
      '<rect x="41" y="39" width="18" height="20" rx="7" fill="#ff9fb5"/>' + `<ellipse cx="20" cy="37" rx="4" ry="2.6" ${shine}/>`,
  },
  bubble: {
    name: '하트 말풍선',
    body: '<path fill="#bfeee0" d="M22 14 H78 Q92 14 92 28 V54 Q92 68 78 68 H50 L30 86 L34 68 H22 Q8 68 8 54 V28 Q8 14 22 14 Z"/>' +
      '<path fill="#ff9fb5" stroke-width="3" d="M50 55 C40 48 35 43 35 37 C35 32 39 29 43 29 C46 29 49 31 50 34 C51 31 54 29 57 29 C61 29 65 32 65 37 C65 43 60 48 50 55 Z"/>' +
      `<ellipse cx="19" cy="27" rx="5" ry="3" ${shine}/>`,
  },
  cloud: {
    name: '구름',
    body: '<path fill="#cfe8ff" d="M26 76 C13 76 6 67 6 57 C6 46 15 39 25 40 C27 26 38 18 51 18 C63 18 73 26 75 38 C86 37 94 46 94 57 C94 67 86 76 75 76 Z"/>' +
      face(50, 54, 10) + `<ellipse cx="38" cy="30" rx="6" ry="3.4" transform="rotate(-20 38 30)" ${shine}/>`,
  },
  flower: {
    name: '꽃',
    body: '<g fill="#ffd1dc"><circle cx="50" cy="25" r="18"/><circle cx="73.8" cy="42.3" r="18"/><circle cx="64.7" cy="70.2" r="18"/>' +
      '<circle cx="35.3" cy="70.2" r="18"/><circle cx="26.2" cy="42.3" r="18"/></g>' +
      '<circle cx="50" cy="50" r="14" fill="#ffe08a"/>' + `<circle cx="45" cy="45" r="3" ${shine}/>`,
  },
  bear: {
    name: '곰',
    body: '<g fill="#e8c9a8"><circle cx="25" cy="27" r="14"/><circle cx="75" cy="27" r="14"/><circle cx="50" cy="56" r="36"/></g>' +
      '<circle cx="25" cy="27" r="7" fill="#d9a98a" stroke="none"/><circle cx="75" cy="27" r="7" fill="#d9a98a" stroke="none"/>' +
      '<ellipse cx="50" cy="67" rx="14" ry="10" fill="#f7e6d3" stroke-width="3"/>' +
      `<ellipse cx="50" cy="63" rx="4.6" ry="3.2" ${eye}/><path d="M50 66 V70 M45 71 Q50 74 55 71" ${thin}/>` +
      `<circle cx="37" cy="51" r="3.6" ${eye}/><circle cx="63" cy="51" r="3.6" ${eye}/>` +
      `<ellipse cx="28" cy="63" rx="5" ry="3.2" ${cheek}/><ellipse cx="72" cy="63" rx="5" ry="3.2" ${cheek}/>`,
  },
  cat: {
    name: '고양이',
    body: '<path fill="#e3dcf2" d="M18 42 L21 12 L41 28 Q50 25 59 28 L79 12 L82 42 Q90 54 86 67 Q78 88 50 88 Q22 88 14 67 Q10 54 18 42 Z"/>' +
      '<path d="M25 22 L27 35 L35 30 Z M75 22 L73 35 L65 30 Z" fill="#ffc2d4" stroke="none"/>' +
      `<circle cx="38" cy="56" r="3.6" ${eye}/><circle cx="62" cy="56" r="3.6" ${eye}/>` +
      '<path d="M46.5 63 H53.5 L50 67 Z" fill="#ff9fb5" stroke-width="2"/>' +
      `<path d="M50 67 Q47 72 43 70 M50 67 Q53 72 57 70 M18 60 L29 62 M18 68 L29 66 M82 60 L71 62 M82 68 L71 66" ${thin}/>` +
      `<ellipse cx="30" cy="68" rx="4.5" ry="3" ${cheek}/><ellipse cx="70" cy="68" rx="4.5" ry="3" ${cheek}/>`,
  },
  bunny: {
    name: '토끼',
    body: '<g fill="#f6dbe6"><ellipse cx="36" cy="28" rx="10" ry="22" transform="rotate(-10 36 28)"/>' +
      '<ellipse cx="64" cy="28" rx="10" ry="22" transform="rotate(10 64 28)"/><circle cx="50" cy="64" r="29"/></g>' +
      '<ellipse cx="36" cy="30" rx="4.6" ry="14" transform="rotate(-10 36 30)" fill="#ffb3c7" stroke="none"/>' +
      '<ellipse cx="64" cy="30" rx="4.6" ry="14" transform="rotate(10 64 30)" fill="#ffb3c7" stroke="none"/>' +
      face(50, 63, 10),
  },
  rainbow: {
    name: '무지개',
    body: '<path fill="#ffb3c7" d="M6 74 A44 44 0 0 1 94 74 Z"/><path fill="#ffe08a" d="M16 74 A34 34 0 0 1 84 74 Z"/>' +
      '<path fill="#bfeee0" d="M26 74 A24 24 0 0 1 74 74 Z"/><path fill="#cfe8ff" d="M36 74 A14 14 0 0 1 64 74 Z"/>' +
      '<g fill="#fff"><path d="M4 88 Q0 77 11 75 Q13 65 25 68 Q35 65 37 76 Q45 78 41 88 Z"/>' +
      '<path d="M96 88 Q100 77 89 75 Q87 65 75 68 Q65 65 63 76 Q55 78 59 88 Z"/></g>',
  },
  cherry: {
    name: '체리',
    body: '<path d="M33 56 Q40 32 60 14 M68 50 Q64 32 60 14" fill="none"/>' +
      '<path fill="#c8ecc0" d="M60 14 Q77 3 89 17 Q74 27 60 14 Z"/>' +
      '<g fill="#ff9aa8"><circle cx="33" cy="71" r="18"/><circle cx="68" cy="66" r="18"/></g>' +
      `<ellipse cx="26" cy="64" rx="4.5" ry="3" transform="rotate(-35 26 64)" ${shine}/>` +
      `<ellipse cx="61" cy="59" rx="4.5" ry="3" transform="rotate(-35 61 59)" ${shine}/>`,
  },
} satisfies Record<string, { name: string; body: string }>

export type StickerKind = keyof typeof art

export const stickerKinds = Object.keys(art) as StickerKind[]

export const stickerName = (kind: StickerKind) => art[kind].name

// 그림 바깥에 흰 테두리와 그림자가 들어갈 여백을 둔다. (-12 ~ 112)
function stickerSvg(kind: StickerKind) {
  const { body } = art[kind]
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 -12 124 124" width="248" height="248">' +
    '<defs><filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">' +
    '<feGaussianBlur in="SourceAlpha" stdDeviation="2.4"/><feOffset dy="2.4"/>' +
    '<feComponentTransfer><feFuncA type="linear" slope=".3"/></feComponentTransfer>' +
    '<feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>' +
    `<g filter="url(#shadow)"><g fill="#fff" stroke="#fff" stroke-width="14" stroke-linejoin="round" stroke-linecap="round">${body}</g></g>` +
    `<g stroke="${line}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`
}

// 화면의 <img>와 합성 Canvas가 같은 그림을 쓰도록 data URL로 만든다.
const urls = new Map<StickerKind, string>()
export function stickerUrl(kind: StickerKind) {
  let url = urls.get(kind)
  if (!url) {
    url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(stickerSvg(kind))
    urls.set(kind, url)
  }
  return url
}

// Canvas에 그리기 전에 스티커 그림을 디코딩해 둔다. 한 번 불러온 그림은 다시 쓴다.
const images = new Map<StickerKind, Promise<HTMLImageElement>>()
export function stickerImage(kind: StickerKind) {
  let image = images.get(kind)
  if (!image) {
    const element = new Image()
    element.src = stickerUrl(kind)
    image = element.decode().then(() => element, (cause: unknown) => {
      images.delete(kind)
      throw cause
    })
    images.set(kind, image)
  }
  return image
}

// 저장해 둔 값이 알 수 없는 스티커면 빼고 그린다.
export const isStickerKind = (kind: string): kind is StickerKind => kind in art

// 스티커를 프레임 좌표(가로 100 × 세로 220) 그대로 그린다. 크기(size)는 스티커 그림 한 변의 길이다.
export async function drawStickers(context: CanvasRenderingContext2D, stickers: readonly Sticker[], scale: number) {
  const known = stickers.filter(({ kind }) => isStickerKind(kind))
  const loaded = await Promise.all(known.map(({ kind }) => stickerImage(kind as StickerKind)))
  known.forEach((sticker, index) => {
    context.setTransform(scale, 0, 0, scale, 0, 0)
    context.translate(sticker.x, sticker.y)
    context.rotate(sticker.rotation * Math.PI / 180)
    context.drawImage(loaded[index], -sticker.size / 2, -sticker.size / 2, sticker.size, sticker.size)
  })
  context.setTransform(scale, 0, 0, scale, 0, 0)
}
