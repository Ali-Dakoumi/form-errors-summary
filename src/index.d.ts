export type FormErrorIssue = {
  path: string | readonly (string | number)[]
  message: string
}

export type FormErrorSummaryItem = {
  path: string
  label: string
  message: string
  fieldId?: string
  href?: string
}

export type FormErrorsToSummaryOptions = {
  /** Override generated labels by field path. */
  labels?: Readonly<Record<string, string>>
  /** Map field paths to DOM ids to add fieldId and href to each item. */
  fieldIds?: Readonly<Record<string, string>>
  /** Include only these exact field paths. */
  include?: readonly string[]
  /** Exclude these exact field paths. Exclusions take precedence. */
  exclude?: readonly string[]
  /** Move listed field paths to the front in the specified order. */
  order?: readonly string[]
  /** Drop repeated identical messages for the same field. Defaults to false. */
  dedupe?: boolean
  /** Maximum number of returned items. Defaults to Infinity. */
  maxErrors?: number
  /** Separator used to join nested field paths. Defaults to ".". */
  pathSeparator?: string
}

export declare function formErrorsToSummary(
  errors: Readonly<Record<string, unknown>> | readonly FormErrorIssue[] | null | undefined,
  options?: FormErrorsToSummaryOptions,
): FormErrorSummaryItem[]
