import test from "node:test"
import assert from "node:assert/strict"
import { formErrorsToSummary } from "../src/index.js"

test("flattens nested errors and builds readable labels", () => {
  assert.deepEqual(
    formErrorsToSummary({
      firstName: "Required",
      profile: { emailAddress: ["Invalid email", "Use a work address"] },
    }),
    [
      { path: "firstName", label: "First Name", message: "Required" },
      { path: "profile.emailAddress", label: "Email Address", message: "Invalid email" },
      { path: "profile.emailAddress", label: "Email Address", message: "Use a work address" },
    ],
  )
})

test("converts Zod-style issues including array paths", () => {
  assert.deepEqual(
    formErrorsToSummary([
      { path: ["email"], message: "Invalid" },
      { path: ["addresses", 0, "postalCode"], message: "Required" },
    ]),
    [
      { path: "email", label: "Email", message: "Invalid" },
      { path: "addresses.0.postalCode", label: "Postal Code", message: "Required" },
    ],
  )
})

test("supports labels, field links, path separators, and explicit order", () => {
  assert.deepEqual(
    formErrorsToSummary(
      { lastName: "Missing", account: { userName: "Too short" } },
      {
        labels: { "account/userName": "Username" },
        fieldIds: { "account/userName": "user name" },
        order: ["account/userName"],
        pathSeparator: "/",
      },
    ),
    [
      {
        path: "account/userName",
        label: "Username",
        message: "Too short",
        fieldId: "user name",
        href: "#user%20name",
      },
      { path: "lastName", label: "Last Name", message: "Missing" },
    ],
  )
})

test("filters fields and applies the result limit", () => {
  const errors = { email: "Invalid", password: "Short", username: "Missing" }

  assert.deepEqual(
    formErrorsToSummary(errors, { include: ["email", "password"], exclude: ["password"] }),
    [{ path: "email", label: "Email", message: "Invalid" }],
  )
  assert.equal(formErrorsToSummary(errors, { maxErrors: 1 }).length, 1)
  assert.deepEqual(formErrorsToSummary(errors, { maxErrors: 0 }), [])
})

test("deduplicates only when requested", () => {
  const errors = { email: ["Invalid", "Invalid", "Required"] }

  assert.equal(formErrorsToSummary(errors).length, 3)
  assert.deepEqual(
    formErrorsToSummary(errors, { dedupe: true }).map(({ message }) => message),
    ["Invalid", "Required"],
  )
})

test("supports mixed nested array items and ignores blank messages", () => {
  assert.deepEqual(
    formErrorsToSummary({ items: [{ name: "Required" }, { name: "" }] }),
    [{ path: "items.0.name", label: "Name", message: "Required" }],
  )
})

test("does not recurse forever through cyclic error objects", () => {
  const errors = { email: "Invalid" }
  errors.profile = errors

  assert.deepEqual(formErrorsToSummary(errors), [
    { path: "email", label: "Email", message: "Invalid" },
  ])
})

test("handles prototype-related field names as data", () => {
  const errors = JSON.parse('{"__proto__":"Unsafe name","constructor":"Required"}')

  assert.deepEqual(formErrorsToSummary(errors), [
    { path: "__proto__", label: "Proto", message: "Unsafe name" },
    { path: "constructor", label: "Constructor", message: "Required" },
  ])
})

test("returns an empty list for absent errors and rejects invalid inputs", () => {
  assert.deepEqual(formErrorsToSummary(undefined), [])
  assert.deepEqual(formErrorsToSummary(null), [])
  assert.throws(() => formErrorsToSummary("invalid"), TypeError)
  assert.throws(() => formErrorsToSummary({}, { maxErrors: -1 }), RangeError)
  assert.throws(() => formErrorsToSummary({}, { include: "email" }), TypeError)
})
