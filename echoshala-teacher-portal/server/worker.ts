/** Works through stored jobs in the background. A subclass says how to take and do one. */
export abstract class Worker {
  #work = new Set<Promise<void>>()
  #closed = false
  #timer: NodeJS.Timeout
  #name: string
  #atOnce: number
  constructor(name: string, atOnce: number) {
    this.#name = name
    this.#atOnce = atOnce
    this.#timer = setInterval(() => this.wake(), 60_000).unref()
  }

  /** Takes one job and does it. Returns false if none is waiting. */
  protected abstract next(): Promise<boolean>
  protected get closed() { return this.#closed }

  /** Starts waiting jobs. Safe to call at any time. */
  wake() {
    if (this.#closed || this.#work.size >= this.#atOnce) return
    const work: Promise<void> = this.next().catch((error: unknown) => {
      console.error(`${this.#name} failed:`, error instanceof Error ? error.message : error)
      return false
    }).then((worked) => {
      this.#work.delete(work)
      if (worked) this.wake()
    })
    this.#work.add(work)
  }

  /** Resolves when nothing is being worked on. */
  async idle() {
    while (this.#work.size) await Promise.all(this.#work)
  }

  protected stop() {
    this.#closed = true
    clearInterval(this.#timer)
  }
}
