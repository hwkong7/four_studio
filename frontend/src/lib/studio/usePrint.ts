import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { artworkQuery } from '../../components/Strip'
import { useStudioStore } from '../../store/studio'
import type { Frame } from '../../types/catalog'
import { renderPng } from './composition'

export function resultFileName() {
  const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format().replaceAll('-', '')
  return `four-studio-${date}-${crypto.randomUUID().slice(0, 8)}.png`
}

export function usePrint() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [printing, setPrinting] = useState(false)
  const [error, setError] = useState('')
  const mounted = useRef(false)

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  async function print(frame: Frame) {
    setPrinting(true)
    setError('')
    try {
      const artwork = await queryClient.fetchQuery(artworkQuery(frame))
      const { photos, bw, selectFrame, setResult } = useStudioStore.getState()
      if (!photos.every(Boolean)) throw new Error('사진 네 장이 필요해요.')
      const blob = await renderPng(artwork, photos, bw)
      if (!mounted.current) return
      selectFrame(frame.id)
      setResult({ frame, blob, fileName: resultFileName() })
      void navigate('/studio/result')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'PNG를 만들지 못했어요.')
      setPrinting(false)
    }
  }

  return { print, printing, error }
}
