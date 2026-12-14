function hasOwn(object, key) {
  return Object.prototype.hasOwnProperty.call(object, key)
}

function isIssue(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    typeof value.message === "string" &&
    (typeof value.path === "string" || Array.isArray(value.path))
  )
}

function issuePath(path, separator) {
  if (typeof path === "string") return path
  return path.map(String).join(separator)
}

function defaultLabel(path, separator) {
  if (!path) return "Form"

  const parts = path.split(separator).filter(Boolean)
  let label = parts.at(-1) ?? "Form"
  if (/^\d+$/.test(label) && parts.length > 1) label = parts.at(-2)

  label = label
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1 $2")
    .replace(/[._-]+/g, " ")
    .trim()

  return label ? label[0].toUpperCase() + label.slice(1) : "Form"
}

function assertOptions(options) {
  if (options === undefined) return {}
  if (options === null || typeof options !== "object" || Array.isArray(options)) {
    throw new TypeError("Options must be an object")
  }

  const { maxErrors = Number.POSITIVE_INFINITY, pathSeparator = "." } = options
  if (maxErrors !== Number.POSITIVE_INFINITY && (!Number.isInteger(maxErrors) || maxErrors < 0)) {
    throw new RangeError("maxErrors must be a non-negative integer or Infinity")
  }
  if (typeof pathSeparator !== "string" || pathSeparator.length === 0) {
    throw new TypeError("pathSeparator must be a non-empty string")
  }

  for (const optionName of ["include", "exclude", "order"]) {
    if (options[optionName] !== undefined && !Array.isArray(options[optionName])) {
      throw new TypeError(`${optionName} must be an array of field paths`)
    }
  }

  for (const optionName of ["labels", "fieldIds"]) {
    const value = options[optionName]
    if (value !== undefined && (value === null || typeof value !== "object" || Array.isArray(value))) {
      throw new TypeError(`${optionName} must be an object keyed by field path`)
    }
  }

  if (options.dedupe !== undefined && typeof options.dedupe !== "boolean") {
    throw new TypeError("dedupe must be a boolean")
  }

  return { ...options, maxErrors, pathSeparator }
}

/**
 * Flatten nested form errors or issue arrays into items suitable for an error summary.
 * @param {Record<string, unknown> | readonly unknown[] | null | undefined} errors
 * @param {object} options
 * @returns {Array<{ path: string, label: string, message: string, fieldId?: string, href?: string }>}
 */
export function formErrorsToSummary(errors, rawOptions = {}) {
  const options = assertOptions(rawOptions)
  const separator = options.pathSeparator ?? "."

  if (errors == null) return []
  if (typeof errors !== "object") {
    throw new TypeError("Errors must be an object, an issue array, null, or undefined")
  }

  const entries = []
  const add = (path, message) => {
    if (typeof message === "string" && message.trim() !== "") {
      entries.push({ path, message })
    }
  }

  if (Array.isArray(errors)) {
    for (const issue of errors) {
      if (isIssue(issue)) add(issuePath(issue.path, separator), issue.message)
    }
  } else {
    const ancestors = new WeakSet()
    const visit = (value, path) => {
      if (typeof value === "string") {
        add(path, value)
        return
      }
      if (value === null || typeof value !== "object") return
      if (ancestors.has(value)) return

      ancestors.add(value)
      if (Array.isArray(value)) {
        if (value.every((item) => typeof item === "string")) {
          for (const message of value) add(path, message)
        } else {
          value.forEach((item, index) => visit(item, path ? `${path}${separator}${index}` : String(index)))
        }
      } else {
        for (const key of Object.keys(value)) {
          visit(value[key], path ? `${path}${separator}${key}` : key)
        }
      }
      ancestors.delete(value)
    }

    ancestors.add(errors)
    for (const key of Object.keys(errors)) visit(errors[key], key)
    ancestors.delete(errors)
  }

  const include = options.include ? new Set(options.include) : null
  const exclude = new Set(options.exclude ?? [])
  const seen = new Set()
  const filtered = []

  for (const entry of entries) {
    if (include && !include.has(entry.path)) continue
    if (exclude.has(entry.path)) continue

    if (options.dedupe) {
      const duplicateKey = `${entry.path}\u0000${entry.message}`
      if (seen.has(duplicateKey)) continue
      seen.add(duplicateKey)
    }
    filtered.push(entry)
  }

  if (options.order) {
    const order = new Map(options.order.map((path, index) => [path, index]))
    filtered.sort((left, right) => {
      const leftOrder = order.has(left.path) ? order.get(left.path) : Number.POSITIVE_INFINITY
      const rightOrder = order.has(right.path) ? order.get(right.path) : Number.POSITIVE_INFINITY
      return leftOrder - rightOrder
    })
  }

  const labels = options.labels ?? {}
  const fieldIds = options.fieldIds ?? {}
  return filtered.slice(0, options.maxErrors).map(({ path, message }) => {
    const label = hasOwn(labels, path) ? labels[path] : defaultLabel(path, separator)
    const fieldId = hasOwn(fieldIds, path) ? fieldIds[path] : undefined
    const item = { path, label, message }
    if (typeof fieldId === "string" && fieldId.length > 0) {
      item.fieldId = fieldId
      item.href = `#${encodeURIComponent(fieldId)}`
    }
    return item
  })
}
