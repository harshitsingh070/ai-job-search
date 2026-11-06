import { describe, expect, test } from "bun:test"
import { htmlToText, isoDate, matchesQuery, resolveBoardId, withinAge } from "../src/helpers.js"

describe("matchesQuery", () => {
  test("requires every query token in the title", () => {
    expect(matchesQuery("Software Engineer Intern", "software intern")).toBe(true)
    expect(matchesQuery("Software Engineer Intern", "backend intern")).toBe(false)
    expect(matchesQuery("Senior Java Developer", "java")).toBe(true)
  })
})

describe("isoDate", () => {
  test("extracts the date part of an ISO timestamp", () => {
    expect(isoDate("2026-10-22T09:16:15-04:00")).toBe("2026-10-22")
  })
  test("returns null for missing or malformed values", () => {
    expect(isoDate(null)).toBeNull()
    expect(isoDate(undefined)).toBeNull()
    expect(isoDate("not a date")).toBeNull()
  })
})

describe("withinAge", () => {
  test("keeps undated jobs and accepts an open window", () => {
    expect(withinAge(null, 14)).toBe(true)
    expect(withinAge("2020-01-01", 9999)).toBe(true)
  })
  test("drops old dated jobs", () => {
    expect(withinAge("2020-01-01", 14)).toBe(false)
  })
})

describe("resolveBoardId", () => {
  test("accepts a board-scoped id", () => {
    expect(resolveBoardId("groww:4970739101")).toEqual({ token: "groww", jobId: "4970739101" })
  })
  test("accepts a Greenhouse board URL", () => {
    expect(resolveBoardId("https://boards.greenhouse.io/figma/jobs/5426468004")).toEqual({
      token: "figma",
      jobId: "5426468004",
    })
  })
  test("rejects a bare id", () => {
    expect(resolveBoardId("4970739101")).toBeNull()
  })
})

describe("htmlToText", () => {
  test("decodes Greenhouse's escaped HTML and strips tags", () => {
    const html = "&lt;div&gt;&lt;strong&gt;About Groww:&lt;/strong&gt;&lt;/div&gt;&lt;div&gt;Build &amp;amp; ship&lt;/div&gt;"
    const text = htmlToText(html)
    expect(text).toContain("About Groww:")
    expect(text).toContain("Build & ship")
    expect(text).not.toContain("<div>")
  })
  test("returns null for empty content", () => {
    expect(htmlToText("")).toBeNull()
  })
})
