export interface AlbumItem {
  id: string
  blob: Blob
  createdAt: number
}

const storeName = 'photos'

function openAlbum() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('four-studio-album', 1)
    request.onupgradeneeded = () => request.result.createObjectStore(storeName, { keyPath: 'id' })
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>) {
  const database = await openAlbum()
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(storeName, mode)
      const request = action(transaction.objectStore(storeName))
      transaction.oncomplete = () => resolve(request.result)
      transaction.onerror = transaction.onabort = () => reject(transaction.error)
    })
  } finally {
    database.close()
  }
}

export async function listAlbum() {
  const items = await run<AlbumItem[]>('readonly', (store) => store.getAll())
  return items.sort((a, b) => b.createdAt - a.createdAt)
}

// 같은 완성본을 다시 넣어도 하나만 남도록 id로 덮어쓴다.
export function saveToAlbum(id: string, blob: Blob) {
  return run('readwrite', (store) => store.put({ id, blob, createdAt: Date.now() } satisfies AlbumItem))
}

export function removeFromAlbum(id: string) {
  return run('readwrite', (store) => store.delete(id))
}
