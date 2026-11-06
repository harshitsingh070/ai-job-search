import {
  htmlToText,
  isoDate,
  jobUrl,
  loadCompanies,
  requestJson,
  resolveWorkdayId,
  writeError,
  type Company,
  type JobDetail,
} from "../helpers.js"

export interface DetailOpts {
  id: string
  format: "json" | "plain"
}

interface WorkdayInfo {
  title?: string
  location?: string
  postedOn?: string
  startDate?: string
  endDate?: string | null
  jobDescription?: string
  externalUrl?: string
  timeType?: string
  jobReqId?: string
  canApply?: boolean
  jobPostingId?: string
}

export async function runDetail(opts: DetailOpts): Promise<number> {
  try {
    const resolved = resolveWorkdayId(opts.id)
    if (!resolved) {
      writeError(
        "detail needs a tenant:site:/job/... id (from search) or a <tenant>.wdX.myworkdayjobs.com/<site>/job/... URL",
        "BAD_ID",
      )
      return 1
    }
    const company = loadCompanies().find(
      (c: Company) => c.tenant.toLowerCase() === resolved.tenant.toLowerCase() && c.site === resolved.site,
    )
    if (!company) {
      writeError(
        `no configured company for tenant "${resolved.tenant}" and site "${resolved.site}"; add it to companies.json`,
        "UNKNOWN_COMPANY",
      )
      return 1
    }

    const url = `${hostFor(company)}/wday/cxs/${company.tenant}/${company.site}${resolved.path}`
    const doc = (await requestJson(company, url)) as { jobPostingInfo?: WorkdayInfo } | null
    if (doc === null || !doc.jobPostingInfo) {
      writeError("posting not found", "NOT_FOUND")
      return 1
    }
    const info = doc.jobPostingInfo
    const description = htmlToText(info.jobDescription)
    const detail: JobDetail = {
      id: `${company.tenant}:${company.site}:${resolved.path}`,
      title: info.title?.trim() || "(untitled)",
      company: company.name,
      location: info.location?.trim() || null,
      date: isoDate(info.startDate),
      url: info.externalUrl ?? jobUrl(company, resolved.path),
      deadline: isoDate(info.endDate),
      tenant: company.tenant,
      description,
      employmentType: info.timeType ?? null,
      requisitionId: info.jobReqId ?? null,
      isActive: typeof info.canApply === "boolean" ? info.canApply : description ? true : null,
    }

    if (opts.format === "plain") {
      process.stdout.write(
        `${detail.title}\n${detail.company} · ${detail.location ?? "—"} · ${detail.date ?? "—"}\n${detail.url}\n\n${detail.description ?? "(no description)"}\n`,
      )
    } else {
      process.stdout.write(JSON.stringify(detail, null, 2) + "\n")
    }
    return 0
  } catch (error) {
    writeError(error instanceof Error ? error.message : String(error), "DETAIL_FAILED")
    return 1
  }
}

function hostFor(company: Company): string {
  return `https://${company.tenant}.${company.wd}.myworkdayjobs.com`
}
