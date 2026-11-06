import { describe, expect, test } from "bun:test"
import { htmlToText, isoDate, parsePostedOn, resolveWorkdayId, withinAge } from "../src/helpers.js"

describe("parsePostedOn", () => {
  test("parses the relative labels Workday emits", () => {
    expect(parsePostedOn("Posted Today").ageDays).toBe(0)
    expect(parsePostedOn("Posted Yesterday").ageDays).toBe(1)
    expect(parsePostedOn("Posted 4 Days Ago").ageDays).toBe(4)
    expect(parsePostedOn("Posted 3 Days Ago").date).not.toBeNull()
  })
  test("treats 30+ days as an unknown exact date but age 30", () => {
    expect(parsePostedOn("Posted 30+ Days Ago")).toEqual({ date: null, ageDays: 30 })
  })
  test("returns nulls for an unknown label", () => {
    expect(parsePostedOn("Recently added")).toEqual({ date: null, ageDays: null })
  })
})

describe("withinAge", () => {
  test("drops 30+ day postings when the window is 14 days", () => {
    expect(withinAge(parsePostedOn("Posted 30+ Days Ago"), 14)).toBe(false)
    expect(withinAge(parsePostedOn("Posted 2 Days Ago"), 14)).toBe(true)
  })
  test("keeps everything when no window is set", () => {
    expect(withinAge(parsePostedOn("Posted 30+ Days Ago"), 9999)).toBe(true)
  })
})

describe("resolveWorkdayId", () => {
  test("parses a tenant:site:path id", () => {
    expect(resolveWorkdayId("maersk:Maersk_Manual:/job/Mexico/Accounts_R1")).toEqual({
      tenant: "maersk",
      site: "Maersk_Manual",
      path: "/job/Mexico/Accounts_R1",
    })
  })
  test("parses a public Workday URL", () => {
    expect(
      resolveWorkdayId("https://maersk.wd3.myworkdayjobs.com/Maersk_Manual/job/Mexico/Accounts_R1"),
    ).toEqual({ tenant: "maersk", site: "Maersk_Manual", path: "/job/Mexico/Accounts_R1" })
  })
  test("rejects a non-Workday URL", () => {
    expect(resolveWorkdayId("https://example.com/job/1")).toBeNull()
  })
})

describe("isoDate", () => {
  test("extracts the date part", () => {
    expect(isoDate("2026-10-26")).toBe("2026-10-26")
    expect(isoDate(null)).toBeNull()
  })
})

describe("htmlToText", () => {
  test("strips tags and decodes entities", () => {
    const text = htmlToText("<p>Join &amp; build</p><ul><li>Java</li></ul>")
    expect(text).toContain("Join & build")
    expect(text).toContain("Java")
    expect(text).not.toContain("<p>")
  })
})
