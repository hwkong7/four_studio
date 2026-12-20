import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { artworkQuery } from '../../components/Strip'
import { useStudioStore } from '../../store/studio'
import type { Frame } from '../../types/catalog'
import { renderPng } from './composition'

function resultFileName() {
  const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format().replaceAll('-', '')
  return `four-studio-${date}-${crypto.randomUUID().slice(0, 8)}.png`
}

export function usePrint(frame: Frame) {
  const navigate = useNavigate()
  const artwork = useQuery(artworkQuery(frame))
  const [printing, setPrinting] = useState(false)
  const [error, setError] = useState('')
  const mounted = useRef(false)

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  async function print() {
    setPrinting(true)
    setError('')
    try {
      const data = artwork.data ?? (await artwork.refetch({ throwOnError: true })).data
      const { photos, bw, setResult } = useStudioStore.getState()
      if (!data || !photos.every(Boolean)) throw new Error('사진 네 장이 필요해요.')
      const blob = await renderPng(data, photos, bw)
      if (!mounted.current) return
      setResult({ frameId: frame.id, blob, fileName: resultFileName() })
      void navigate(`/studio/${frame.id}/result`)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'PNG를 만들지 못했어요.')
      setPrinting(false)
    }
  }

  return { print, printing, error }
}
