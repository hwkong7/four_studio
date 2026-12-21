import { useEffect, useState } from 'react'

// Blob을 <img>에 쓸 수 있는 임시 주소로 바꾸고, 화면에서 사라지면 주소를 해제해 메모리를 돌려준다.
export function useObjectUrl(blob?: Blob) {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    if (!blob) return
    const next = URL.createObjectURL(blob)
    setUrl(next)
    return () => {
      URL.revokeObjectURL(next)
      setUrl(undefined)
    }
  }, [blob])
  return url
}
