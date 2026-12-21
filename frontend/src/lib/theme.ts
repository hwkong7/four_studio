import type { CSSProperties } from 'react'
import type { Frame } from '../types/catalog'

// 처음 들어왔을 때 골라져 있는 기본 프레임
export const defaultFrameName = 'Pure White'
const darkInk = '#221C26'
const white = '#FFFFFF'

// 프레임 배경색 → 그 프레임을 골랐을 때의 벽 색
const walls: Record<string, string> = {
  '#FFFFFF': '#E3E3E3', '#202020': '#363636', '#EDE4D5': '#D8C7AB', '#F3D5DF': '#E1B4C4',
  '#282522': '#3F3C38', '#8EA6BE': '#6A8DAF', '#D8C5A8': '#C3A97F', '#EBC9D4': '#D9A9B9',
  '#E8B8C3': '#D698A7', '#F3E5D4': '#DFC7AA', '#F9E6E3': '#E9C6C0', '#D7B99E': '#C49C76',
  '#C8DBE8': '#A1C2D8', '#285B46': '#004932', '#AA3843': '#990D2B', '#202D4D': '#314471',
  '#B88C64': '#B27B47', '#F8E9E4': '#E8C9BF', '#712F3A': '#621125', '#EAE9E3': '#CECDC7',
}

// 밝기를 계산해 어두운 색인지 판단한다. 어두운 벽이면 글씨를 흰색으로 바꾼다.
function isDark(color: string) {
  const value = Number.parseInt(color.slice(1), 16)
  return ((value >> 16) * 299 + ((value >> 8) & 255) * 587 + (value & 255) * 114) / 1000 < 100
}

// 아직 프레임을 고르지 않았으면 홈의 사진 기계와 같은 타일 벽과 빨간 기계 색을 쓴다.
const lobby = { wall: '#FBEEE6', frame: '#C3222C' }

// 고른 프레임 색에 맞춰 화면 벽 색과 글씨 색(CSS 변수)을 정한다.
export function frameTheme(frame?: Frame) {
  if (!frame) return {
    wall: lobby.wall,
    style: {
      '--frame': lobby.frame, '--wall': lobby.wall, '--on-wall': darkInk, '--primary': darkInk, '--on-primary': white,
    } as CSSProperties,
  }
  const color = frame.backgroundColor.toUpperCase()
  const wall = walls[color] ?? color
  const dark = isDark(wall)
  return {
    wall,
    style: {
      '--frame': color, '--wall': wall, '--on-wall': dark ? white : darkInk,
      '--primary': dark ? white : darkInk, '--on-primary': dark ? darkInk : white,
    } as CSSProperties,
  }
}
