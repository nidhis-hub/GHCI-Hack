// Where lesson recordings are kept: a private Supabase bucket, or a folder in development.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { createClient } from '@supabase/supabase-js'

export interface AudioStore {
  /** Saving the same path again replaces the file. */
  put(path: string, bytes: Buffer, mime: string): Promise<void>
  get(path: string): Promise<Buffer>
}

export const folderStore = (folder: string): AudioStore => ({
  async put(path, bytes) {
    const file = join(folder, path)
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, bytes)
  },
  get: (path) => readFile(join(folder, path)),
})

export function memoryStore(): AudioStore & { files: Map<string, Buffer> } {
  const files = new Map<string, Buffer>()
  return {
    files,
    put: async (path, bytes) => void files.set(path, bytes),
    async get(path) {
      const bytes = files.get(path)
      if (!bytes) throw new Error('No such file')
      return bytes
    },
  }
}

/** The bucket is made by the migration. It is private: only the secret key opens it. */
export function supabaseStore(url: string, secretKey: string): AudioStore {
  const bucket = createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } }).storage.from('lesson-audio')
  return {
    async put(path, bytes, mime) {
      const { error } = await bucket.upload(path, bytes, { contentType: mime, upsert: true })
      if (error) throw error
    },
    async get(path) {
      const { data, error } = await bucket.download(path)
      if (error) throw error
      return Buffer.from(await data.arrayBuffer())
    },
  }
}
