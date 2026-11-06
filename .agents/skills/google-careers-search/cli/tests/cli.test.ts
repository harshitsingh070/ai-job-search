import { describe, expect, test } from "bun:test"
import { runCLI } from "./helpers"

describe("google-careers-cli argument validation", () => {
  test("missing --query exits 1 with NO_QUERY", async () => {
    const result = await runCLI(["search"])
    expect(result.exitCode).toBe(1)
    expect(JSON.parse(result.stderr).code).toBe("NO_QUERY")
  })

  test("unknown flag (e.g. --jobage) is rejected instead of ignored", async () => {
    const result = await runCLI(["search", "-q", "software engineer", "--jobage", "14"])
    expect(result.exitCode).toBe(1)
    expect(JSON.parse(result.stderr).code).toBe("UNKNOWN_FLAG")
  })

  test("a non-Google URL is rejected by detail", async () => {
    const result = await runCLI(["detail", "https://example.com/jobs/results/123456"])
    expect(result.exitCode).toBe(1)
    expect(JSON.parse(result.stderr).code).toBe("BAD_ID")
  })
})
