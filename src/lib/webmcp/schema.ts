// ---------------------------------------------------------------------------
// Tool descriptors for WebMCP.
//
// A tool's input is described ONCE, as a map of `Field`s. Each field carries
// both its JSON Schema fragment (what the agent reads) and its parser (what we
// enforce at call time), so the two can never drift apart — the usual failure
// mode of hand-writing a schema next to a hand-written validator.
//
// Parsers throw with the valid range or option list in the message. An agent
// that gets `padding 必须在 0–40 之间，收到 80` can retry; one that gets
// `Invalid input` cannot.
// ---------------------------------------------------------------------------

export interface JsonSchema {
  type: 'object'
  properties: Record<string, unknown>
  required?: string[]
}

export interface Field {
  schema: Record<string, unknown>
  parse(value: unknown, name: string): unknown
}

export interface PicShotTool {
  name: string
  title: string
  description: string
  inputSchema: JsonSchema
  execute(input: Record<string, unknown>): unknown | Promise<unknown>
  /** true when the tool only reads state — lets agents call it freely */
  readOnly?: boolean
}

// --- field constructors -----------------------------------------------------

export function num(description: string, min: number, max: number, step?: number): Field {
  return {
    schema: {
      type: 'number',
      description: `${description}（${min}–${max}）`,
      minimum: min,
      maximum: max,
      ...(step ? { multipleOf: step } : {}),
    },
    parse(v, name) {
      const n = typeof v === 'string' ? Number(v) : v
      if (typeof n !== 'number' || !Number.isFinite(n)) {
        throw new Error(`${name} 需要是数字，收到 ${JSON.stringify(v)}`)
      }
      if (n < min || n > max) {
        throw new Error(`${name} 必须在 ${min}–${max} 之间，收到 ${n}`)
      }
      return n
    },
  }
}

export function text(description: string, maxLength = 20000): Field {
  return {
    schema: { type: 'string', description, maxLength },
    parse(v, name) {
      if (typeof v !== 'string') throw new Error(`${name} 需要是字符串`)
      if (v.length > maxLength) {
        throw new Error(`${name} 太长了（${v.length} 字符，上限 ${maxLength}）`)
      }
      return v
    },
  }
}

export function bool(description: string): Field {
  return {
    schema: { type: 'boolean', description },
    parse(v, name) {
      if (typeof v === 'boolean') return v
      if (v === 'true') return true
      if (v === 'false') return false
      throw new Error(`${name} 需要是 true 或 false`)
    },
  }
}

export function choice(description: string, values: readonly string[]): Field {
  return {
    schema: { type: 'string', description, enum: [...values] },
    parse(v, name) {
      if (typeof v === 'string' && values.includes(v)) return v
      throw new Error(
        `${name} 只能是以下之一：${values.join(' / ')}。收到 ${JSON.stringify(v)}`,
      )
    },
  }
}

/**
 * A numeric enum. Accepts `30` and `"30"` alike — an agent that quotes a number
 * has not made a real mistake, and failing it just costs a retry round-trip.
 */
export function numChoice(description: string, values: readonly number[]): Field {
  return {
    schema: { type: 'number', description, enum: [...values] },
    parse(v, name) {
      const n = typeof v === 'string' ? Number(v) : v
      if (typeof n === 'number' && values.includes(n)) return n
      throw new Error(
        `${name} 只能是以下之一：${values.join(' / ')}。收到 ${JSON.stringify(v)}`,
      )
    },
  }
}

/**
 * CSS colour. Deliberately permissive — `rgba()`, `hsl()` and named colours all
 * render fine, so rejecting anything but hex would only frustrate the agent.
 */
export function color(description: string): Field {
  return {
    schema: {
      type: 'string',
      description: `${description}，任何 CSS 颜色写法，如 #6366f1 / rgba(0,0,0,.5) / transparent`,
    },
    parse(v, name) {
      if (typeof v !== 'string' || !v.trim()) throw new Error(`${name} 需要是 CSS 颜色字符串`)
      return v.trim()
    },
  }
}

export function list(description: string, items: Record<string, unknown>, maxItems = 64): Field {
  return {
    schema: { type: 'array', description, items, maxItems },
    parse(v, name) {
      if (!Array.isArray(v)) throw new Error(`${name} 需要是数组`)
      if (v.length > maxItems) throw new Error(`${name} 最多 ${maxItems} 项`)
      return v
    },
  }
}

export function intList(description: string, min: number, max: number): Field {
  return {
    schema: { type: 'array', description, items: { type: 'integer', minimum: min, maximum: max } },
    parse(v, name) {
      if (!Array.isArray(v)) throw new Error(`${name} 需要是整数数组`)
      return v.map((n) => {
        const i = Math.round(Number(n))
        if (!Number.isFinite(i) || i < min || i > max) {
          throw new Error(`${name} 的元素必须是 ${min}–${max} 的整数，收到 ${JSON.stringify(n)}`)
        }
        return i
      })
    },
  }
}

// --- assembly ---------------------------------------------------------------

export function fieldsToSchema(fields: Record<string, Field>, required: string[] = []): JsonSchema {
  const properties: Record<string, unknown> = {}
  for (const [key, f] of Object.entries(fields)) properties[key] = f.schema
  return required.length ? { type: 'object', properties, required } : { type: 'object', properties }
}

/**
 * Copy the fields the agent actually supplied onto `target`, validating each.
 * Omitted fields are left alone — every `set_*` tool is a partial update, so an
 * agent can nudge one value without restating the whole object.
 */
export function applyFields(
  target: Record<string, unknown>,
  input: Record<string, unknown>,
  fields: Record<string, Field>,
): string[] {
  const applied: string[] = []
  for (const [key, f] of Object.entries(fields)) {
    const v = input?.[key]
    if (v === undefined || v === null) continue
    target[key] = f.parse(v, key)
    applied.push(key)
  }
  return applied
}

/** guard for tools where doing nothing is always a mistake */
export function requireAny(applied: string[], fields: Record<string, Field>) {
  if (applied.length) return
  throw new Error(`没有提供任何字段。可用字段：${Object.keys(fields).join(', ')}`)
}
