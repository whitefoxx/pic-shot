// ---------------------------------------------------------------------------
// WebMCP registration — the browser-facing half.
//
// Deliberately separate from the tool definitions: the landing page registers
// exactly one tool, and if it reached the registry through the same module as
// `buildEditorTools` it would drag the whole editor (gsap, the exporters, the
// highlighter) into the entry chunk to do it.
//
// Spec: https://webmachinelearning.github.io/webmcp/
// Ships behind `chrome://flags/#enable-webmcp-testing` in Chromium ≥146, so
// everything here is strictly additive — with no support the app is unchanged.
// ---------------------------------------------------------------------------

import type { PicShotTool } from './schema'

export interface ModelContextToolDescriptor {
  name: string
  title?: string
  description: string
  inputSchema?: object
  execute(input: Record<string, unknown>): unknown | Promise<unknown>
  annotations?: { readOnlyHint?: boolean; untrustedContentHint?: boolean }
}

export interface ModelContextLike {
  registerTool(
    tool: ModelContextToolDescriptor,
    options?: { signal?: AbortSignal; exposedTo?: string[] },
  ): Promise<void>
  getTools?(options?: { fromOrigins?: string[] }): Promise<{ name: string }[]>
}

declare global {
  interface Document {
    readonly modelContext?: ModelContextLike
  }
  interface Navigator {
    readonly modelContext?: ModelContextLike
  }
}

/**
 * `navigator.modelContext` was the original home and is deprecated as of
 * Chromium 150 — keep reading it so the feature does not silently vanish for
 * anyone on an older build that shipped the early preview.
 */
export function getModelContext(): ModelContextLike | null {
  if (typeof document === 'undefined') return null
  const mc = document.modelContext ?? navigator.modelContext
  return mc && typeof mc.registerTool === 'function' ? mc : null
}

export function isWebMcpSupported(): boolean {
  return getModelContext() !== null
}

export interface RegisterResult {
  supported: boolean
  registered: string[]
  failed: { name: string; error: string }[]
}

export async function registerTools(
  tools: PicShotTool[],
  signal: AbortSignal,
): Promise<RegisterResult> {
  const mc = getModelContext()
  if (!mc) return { supported: false, registered: [], failed: [] }

  const registered: string[] = []
  const failed: { name: string; error: string }[] = []

  for (const tool of tools) {
    if (signal.aborted) break
    try {
      await mc.registerTool(
        {
          name: tool.name,
          title: tool.title,
          description: tool.description,
          inputSchema: tool.inputSchema,
          execute: wrapExecute(tool),
          annotations: { readOnlyHint: !!tool.readOnly },
        },
        { signal },
      )
      registered.push(tool.name)
    } catch (e) {
      // one bad tool must not take the rest of the surface down with it
      failed.push({ name: tool.name, error: (e as Error).message })
    }
  }

  return { supported: true, registered, failed }
}

/**
 * Normalise whatever a tool throws into an `Error` carrying a sentence the
 * agent can act on. A thrown string or a DOMException would otherwise reach the
 * agent as "[object Object]", which tells it nothing about how to retry.
 */
function wrapExecute(tool: PicShotTool) {
  return async (input: Record<string, unknown>) => {
    try {
      return plain(await tool.execute(input ?? {}))
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e)
      throw new Error(`${tool.name}: ${message}`)
    }
  }
}

/**
 * Deep-copy the result into ordinary objects before it leaves the page.
 *
 * Tool results are handed across an agent boundary, which serialises them with
 * structured clone — and a Vue reactive `Proxy` does not survive that: it comes
 * out the other side as `{}`, silently, with no error. Returning a slice of
 * live store state is the natural thing to write in a tool, so the conversion
 * belongs here where it cannot be forgotten rather than in 26 call sites.
 */
function plain<T>(value: T): T {
  if (value === undefined || value === null) return value
  try {
    return JSON.parse(JSON.stringify(value)) as T
  } catch {
    return value
  }
}
