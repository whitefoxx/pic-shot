// The editor's WebMCP tool surface. Importing this pulls in every tool module,
// so only the editor should — see `./register` for the browser-facing half that
// the landing page uses on its own.

import type { ToolContext } from './context'
import type { PicShotTool } from './schema'
import { inspectTools } from './tools/inspect'
import { contentTools } from './tools/content'
import { styleTools } from './tools/style'
import { annotateTools } from './tools/annotate'
import { outputTools } from './tools/output'

export * from './register'

/** everything an agent can do inside the editor */
export function buildEditorTools(ctx: ToolContext): PicShotTool[] {
  return [
    ...inspectTools(ctx),
    ...contentTools(ctx),
    ...styleTools(ctx),
    ...annotateTools(ctx),
    ...outputTools(ctx),
  ]
}
