# form-errors-summary

Turn nested client-side validation errors or Zod-style issues into a flat, framework-agnostic list for rendering an accessible form error summary. No dependencies, DOM access, or framework runtime required.

## Install

```sh
npm install form-errors-summary
```

## Nested form errors

```js
import { formErrorsToSummary } from "form-errors-summary"

const summary = formErrorsToSummary({
  email: ["Enter a valid email", "Use your work address"],
  profile: { displayName: "This field is required" },
})

// [
//   { path: "email", label: "Email", message: "Enter a valid email" },
//   { path: "email", label: "Email", message: "Use your work address" },
//   { path: "profile.displayName", label: "Display Name", message: "This field is required" }
// ]
```

## Zod-style issues and options

```js
const summary = formErrorsToSummary(
  [
    { path: ["email"], message: "Enter a valid email" },
    { path: ["addresses", 0, "postalCode"], message: "Enter a postal code" },
  ],
  {
    labels: { "addresses.0.postalCode": "First address postal code" },
    fieldIds: { email: "email-input", "addresses.0.postalCode": "postal-code-0" },
    order: ["email", "addresses.0.postalCode"],
    maxErrors: 5,
  },
)
```

When a field ID is supplied, its item includes `fieldId` and a URL-encoded `href` (for example, `#email-input`). Use those values to render links that take users to the invalid controls. The utility returns data, not HTML; render it with semantic markup such as a heading and a list inside a focusable summary region, and associate each input with its own error using `aria-describedby`.

## Options

- `labels`: path-to-label map; otherwise labels are generated from the final path segment (`firstName` becomes `First Name`).
- `fieldIds`: path-to-DOM-id map; adds `fieldId` and `href` to matching items.
- `include` / `exclude`: exact field-path filters; exclusions win.
- `order`: paths to bring to the front in the requested order; unlisted paths keep their original order.
- `dedupe`: remove repeated identical messages within a field; off by default.
- `maxErrors`: cap the returned items; defaults to `Infinity`.
- `pathSeparator`: separator for nested paths; defaults to `.`.

Nested objects and arrays of strings are supported. Repeated values keep their input order. Zod-style input is an array of `{ path, message }` issues. Blank messages and unsupported issue entries are ignored; `null` and `undefined` produce an empty list. Invalid top-level input or option values throw a `TypeError` or `RangeError` with a descriptive message.

## Development

Requires Node.js 20 or newer. No runtime or development dependencies.

```sh
npm test
npm run check
```

## License

MIT
