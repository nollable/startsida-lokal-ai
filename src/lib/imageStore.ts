// Bakgrundsbilden ligger i IndexedDB: localStorage rymmer bara runt 5 MB totalt
// och kan inte spara filer. Här finns bara en bild åt gången.

const DB_NAME = 'startsida'
const STORE = 'images'
const KEY = 'background'

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('IndexedDB'))
  })
}

// Kör en åtgärd och vänta tills den är sparad på riktigt
async function run<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await open()
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode)
      const request = action(tx.objectStore(STORE))
      tx.oncomplete = () => resolve(request.result)
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB'))
      tx.onabort = () => reject(tx.error ?? new Error('IndexedDB'))
    })
  } finally {
    db.close()
  }
}

export async function saveImage(image: Blob): Promise<void> {
  await run('readwrite', store => store.put(image, KEY))
}

export function loadImage(): Promise<Blob | undefined> {
  return run<Blob | undefined>('readonly', store => store.get(KEY))
}

export async function deleteImage(): Promise<void> {
  await run('readwrite', store => store.delete(KEY))
}
