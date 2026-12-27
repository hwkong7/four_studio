import { useStudioStore } from '../../store/studio'
import type { PhotoTransform, StudioPhoto } from '../../types/studio'

// 구글 로그인과 결제는 다른 사이트에 다녀와야 해서, 그동안만 작업 중인 사진을 이 브라우저에 맡겨 둔다.
type StudioSnapshot = ReturnType<typeof useStudioStore.getState>
interface Draft extends Pick<StudioSnapshot, 'frameId' | 'bw' | 'stickers' | 'result'> {
  shots: { id: string; name: string; transform: PhotoTransform; blob: Blob }[]
  chosen: ({ id: string; transform: PhotoTransform } | null)[]
}

const storeName = 'draft'
const awayKey = 'four-studio-away'
let leaving = false

// 다른 사이트로 넘어가는 중이면 사진이 사라진다는 경고를 띄우지 않는다.
export const isLeaving = () => leaving

export function stay() {
  leaving = false
  sessionStorage.removeItem(awayKey)
  void dropDraft()
}

function openStore() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('four-studio-draft', 1)
    request.onupgradeneeded = () => request.result.createObjectStore(storeName)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function run(action: (store: IDBObjectStore) => IDBRequest | void) {
  const database = await openStore()
  try {
    return await new Promise<unknown>((resolve, reject) => {
      const transaction = database.transaction(storeName, 'readwrite')
      const request = action(transaction.objectStore(storeName))
      transaction.oncomplete = () => resolve(request?.result)
      transaction.onerror = transaction.onabort = () => reject(transaction.error)
    })
  } finally {
    database.close()
  }
}

function toBlob(image: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    image.toBlob((blob) => blob ? resolve(blob) : reject(new Error('사진을 잠시 보관하지 못했어요.')), 'image/png')
  })
}

async function toCanvas(blob: Blob) {
  const bitmap = await createImageBitmap(blob)
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width
  canvas.height = bitmap.height
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0)
  bitmap.close()
  return canvas
}

export async function keepDraft() {
  const { shots, photos, frameId, bw, stickers, result } = useStudioStore.getState()
  if (!shots.length) {
    leaving = true
    return
  }
  const draft: Draft = {
    frameId, bw, stickers, result,
    shots: await Promise.all(shots.map(async ({ id, name, transform, image }) => ({ id, name, transform, blob: await toBlob(image) }))),
    chosen: photos.map((photo) => photo && { id: photo.id, transform: photo.transform }),
  }
  await run((store) => store.put(draft, storeName))
  sessionStorage.setItem(awayKey, '1')
  leaving = true
}

const dropDraft = () => run((store) => store.clear()).then(() => undefined, () => undefined)

async function restoreDraft() {
  // 다른 사이트에 다녀온 탭이 아니면 남은 사진을 지우기만 한다.
  if (!sessionStorage.getItem(awayKey)) return dropDraft()
  sessionStorage.removeItem(awayKey)
  try {
    const draft = await run((store) => store.get(storeName)) as Draft | undefined
    await dropDraft()
    if (!draft || useStudioStore.getState().shots.length) return
    const shots: StudioPhoto[] = await Promise.all(draft.shots.map(async ({ blob, ...shot }) => ({ ...shot, image: await toCanvas(blob) })))
    useStudioStore.setState({
      shots, frameId: draft.frameId, bw: draft.bw, stickers: draft.stickers ?? [], result: draft.result,
      photos: draft.chosen.map((item) => {
        const shot = item && shots.find(({ id }) => id === item.id)
        return shot ? { ...shot, transform: item.transform } : null
      }),
    })
  } catch {
    // 되살리지 못하면 처음부터 찍게 둔다.
  }
}

// 로그인이나 결제를 마쳤든 취소하고 돌아왔든 맡겨 둔 사진을 되살린다.
export const draftRestored = restoreDraft()
