import { describe, expect, test } from "bun:test"
import { runCLI } from "./helpers"

describe("wellfound-cli argument validation", () => {
  test("missing --query exits 1 with NO_QUERY", async () => {
    const result = await runCLI(["search"])
    expect(result.exitCode).toBe(1)
    expect(JSON.parse(result.stderr).code).toBe("NO_QUERY")
  })

  test("unknown flag is rejected instead of ignored", async () => {
    const result = await runCLI(["search", "-q", "java developer", "--bogus", "x"])
    expect(result.exitCode).toBe(1)
    expect(JSON.parse(result.stderr).code).toBe("UNKNOWN_FLAG")
  })

  test("numeric detail id is rejected (Wellfound needs the slug)", async () => {
    const result = await runCLI(["detail", "4824894"])
    expect(result.exitCode).toBe(1)
    expect(JSON.parse(result.stderr).code).toBe("BAD_ID")
  })
})
