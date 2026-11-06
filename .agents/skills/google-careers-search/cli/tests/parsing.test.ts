import { describe, expect, test } from "bun:test"
import { parseJobCards, parseJobDetail } from "../src/helpers"

const CARDS_HTML = `<div class="sMn82b"><div jsdata="Aiqs8c;999;3"><h3 class="QJPWVe">Software Engineer</h3>
<a href="jobs/results/555-software-engineer?q=x"><span>Details</span></a>
<span class="RP7SMd"><span>Google</span></span>
<span class="pwO9Dc vo5qdf"><span class="r0wTof ">Bengaluru, Karnataka, India</span></span></div></div>
<div class="sMn82b"><div jsdata="Aiqs8c;1000;3"><h3 class="QJPWVe">Site Reliability Engineer</h3>
<a href="jobs/results/777-site-reliability-engineer?q=x"><span>Details</span></a>
<span class="pwO9Dc vo5qdf"><span class="r0wTof ">Hyderabad, India</span></span></div></div>
<div class="sMn82b"><div jsdata="Aiqs8c;1001;3"><h3 class="QJPWVe">No href fallback</h3>
<span class="pwO9Dc vo5qdf"><span class="r0wTof ">Pune, India</span></span></div></div>`

describe("parseJobCards", () => {
  test("uses the card href id, not the jsdata next-card id", () => {
    const cards = parseJobCards(CARDS_HTML)
    expect(cards).toHaveLength(3)
    expect(cards[0]).toMatchObject({
      id: "555",
      title: "Software Engineer",
      company: "Google",
      location: "Bengaluru, Karnataka, India",
      date: null,
      url: "https://www.google.com/about/careers/applications/jobs/results/555",
    })
    expect(cards[1].id).toBe("777")
    expect(cards[2].id).toBe("1001")
  })
})

describe("parseJobDetail", () => {
  test("uses the header location and slices the description", () => {
    const html = `<title>Software Engineer - Google Careers</title>
<span class="r0wTof ">Singapore</span>
<span class="pwO9Dc vo5qdf"><i class="place">place</i><span class="r0wTof ">Bengaluru, India</span></span>
<h3>Minimum qualifications:</h3><ul><li>Bachelor's degree.</li></ul>
<h3>About the job</h3><p>Build things at scale.</p>
Google is proud to be an equal opportunity workplace.`
    const job = parseJobDetail(html, "999")
    expect(job.title).toBe("Software Engineer")
    expect(job.location).toBe("Bengaluru, India")
    expect(job.description).toContain("Minimum qualifications")
    expect(job.description).toContain("- Bachelor's degree.")
    expect(job.description).toContain("Build things at scale.")
    expect(job.description).not.toContain("proud")
    expect(job.date).toBeNull()
  })
})
