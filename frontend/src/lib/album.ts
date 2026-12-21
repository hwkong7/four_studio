// '이 기기 앨범': 로그인 없이 완성본을 이 브라우저(IndexedDB)에 보관한다. 서버로는 보내지 않는다.
export interface AlbumItem {
  id: string
  blob: Blob
  createdAt: number
}

const storeName = 'photos'

// 앨범 DB를 연다. 처음이면 photos 저장소를 만든다.
function openAlbum() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('four-studio-album', 1)
    request.onupgradeneeded = () => request.result.createObjectStore(storeName, { keyPath: 'id' })
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

// 트랜잭션 하나를 열어 작업을 실행하고, 끝나면 DB를 닫는다.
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

// 앨범 사진 목록 (최근에 넣은 것부터)
export async function listAlbum() {
  const items = await run<AlbumItem[]>('readonly', (store) => store.getAll())
  return items.sort((a, b) => b.createdAt - a.createdAt)
}

// 같은 완성본을 다시 넣어도 하나만 남도록 id로 덮어쓴다.
export function saveToAlbum(id: string, blob: Blob) {
  return run('readwrite', (store) => store.put({ id, blob, createdAt: Date.now() } satisfies AlbumItem))
}

// 앨범에서 지우기
export function removeFromAlbum(id: string) {
  return run('readwrite', (store) => store.delete(id))
}
