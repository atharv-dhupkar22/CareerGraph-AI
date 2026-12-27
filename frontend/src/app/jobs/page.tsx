 "use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Sidebar from "@/components/Sidebar";

type Job = {
  id: string | number;
  title: string;
  company: string;
  company_logo?: string | null;
  location?: string | null;
  work_mode?: string | null;
  job_type?: string | null;
  category?: string | null;
  salary?: string | null;
  publication_date?: string | null;
  description?: string | null;
  tags?: string[];
  apply_url: string;
  source?: string;
  source_url?: string;
  semantic_similarity?: number | null;
  skill_match_percentage?: number | null;
  overall_match_percentage?: number | null;
  matching_skills?: string[];
  missing_skills?: string[];
};

type JobSearchResponse = {
  success?: boolean;
  source?: string;
  source_url?: string;
  source_notice?: string;
  search_term?: string;
  location_filter?: string | null;
  resume_matching_enabled?: boolean;
  total: number;
  jobs: Job[];
};

const API_URL = process.env.NEXT_PUBLIC_API_URL;

function formatDate(value?: string | null) {
  if (!value) return "Date not provided";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function cleanDescription(value?: string | null) {
  if (!value) return "No description was provided by the job source.";
  const withoutTags = value.replace(/<[^>]*>/g, " ");
  const decoded = withoutTags
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"');
  return decoded.replace(/\s+/g, " ").trim();
}

export default function JobsPage() {
  const [keyword, setKeyword] = useState("Python Developer");
  const [location, setLocation] = useState("India");
  const [resumeId, setResumeId] = useState("");
  const [limit, setLimit] = useState("20");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [result, setResult] = useState<JobSearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);
  const [expandedJob, setExpandedJob] = useState<string | number | null>(null);
  const [darkMode, setDarkMode] = useState(true);

  useEffect(() => {
    const savedTheme = localStorage.getItem("careergraph-theme");
    if (savedTheme === "light") setDarkMode(false);
    if (savedTheme === "dark") setDarkMode(true);
  }, []);

  useEffect(() => {
    localStorage.setItem("careergraph-theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  const theme = useMemo(
    () =>
      darkMode
        ? {
            page: "bg-[#09090b] text-zinc-100",
            panel: "border-zinc-800 bg-zinc-900/70",
            muted: "text-zinc-400",
            input:
              "border-zinc-700 bg-zinc-950 text-zinc-100 placeholder:text-zinc-600 focus:border-violet-500",
            subtle: "bg-zinc-800/70 text-zinc-300",
          }
        : {
            page: "bg-zinc-50 text-zinc-900",
            panel: "border-zinc-200 bg-white",
            muted: "text-zinc-500",
            input:
              "border-zinc-300 bg-white text-zinc-900 placeholder:text-zinc-400 focus:border-violet-500",
            subtle: "bg-zinc-100 text-zinc-700",
          },
    [darkMode]
  );

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSearched(true);
    setResult(null);
    setJobs([]);
    setExpandedJob(null);

    if (!API_URL) {
      setError(
        "NEXT_PUBLIC_API_URL is missing. Add it to frontend/.env.local and restart the frontend server."
      );
      return;
    }

    const trimmedKeyword = keyword.trim();
    if (trimmedKeyword.length < 2) {
      setError("Please enter at least 2 characters in the job keyword.");
      return;
    }

    if (resumeId.trim() && (!/^\d+$/.test(resumeId.trim()) || Number(resumeId) < 1)) {
      setError("Resume ID must be a positive number, or leave it empty for manual search.");
      return;
    }

    const params = new URLSearchParams({
      keyword: trimmedKeyword,
      limit,
    });
    if (location.trim()) params.set("location", location.trim());
    if (resumeId.trim()) params.set("resume_id", resumeId.trim());

    setLoading(true);
    try {
      const response = await fetch(
        `${API_URL.replace(/\/$/, "")}/api/v1/jobs/search?${params.toString()}`
      );
      const data = await response.json();

      if (!response.ok) {
        const detail =
          typeof data?.detail === "string"
            ? data.detail
            : "The job search request could not be completed.";
        throw new Error(detail);
      }

      const payload = data as JobSearchResponse;
      setResult(payload);
      setJobs(Array.isArray(payload.jobs) ? payload.jobs : []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while searching for jobs."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={`min-h-screen ${theme.page}`}>
      <Sidebar />

      <main className="min-h-screen px-4 py-6 sm:px-6 lg:px-10 md:ml-[250px]">
        <div className="mx-auto max-w-6xl">
          <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-violet-400">
                CareerGraph AI / Opportunities
              </p>
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                AI Job Finder
              </h1>
              <p className={`mt-2 max-w-2xl text-sm ${theme.muted}`}>
                Discover live remote opportunities and optionally rank them against
                the skills in your saved resume.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDarkMode((current) => !current)}
              className={`rounded-xl border px-4 py-2 text-sm font-medium transition ${theme.panel} hover:opacity-80`}
            >
              {darkMode ? "☀ Light mode" : "☾ Dark mode"}
            </button>
          </header>

          <section className={`rounded-2xl border p-5 shadow-xl sm:p-6 ${theme.panel}`}>
            <div className="mb-5">
              <h2 className="text-lg font-semibold">Search opportunities</h2>
              <p className={`mt-1 text-sm ${theme.muted}`}>
                Search works without a resume. Add a Resume ID to enable AI skill
                matching and relevance ranking.
              </p>
            </div>

            <form onSubmit={handleSearch} className="grid gap-4 md:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-sm font-medium">Job keyword *</span>
                <input
                  value={keyword}
                  onChange={(event) => setKeyword(event.target.value)}
                  placeholder="e.g. Python Developer"
                  className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition ${theme.input}`}
                  required
                  minLength={2}
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-medium">
                  Location eligibility
                </span>
                <input
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                  placeholder="e.g. India (optional)"
                  className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition ${theme.input}`}
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-medium">
                  Saved Resume ID <span className={theme.muted}>(optional)</span>
                </span>
                <input
                  value={resumeId}
                  onChange={(event) => setResumeId(event.target.value)}
                  inputMode="numeric"
                  placeholder="e.g. 1"
                  className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition ${theme.input}`}
                />
                <span className={`mt-1 block text-xs ${theme.muted}`}>
                  Find the ID shown after uploading your resume.
                </span>
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-medium">Maximum results</span>
                <select
                  value={limit}
                  onChange={(event) => setLimit(event.target.value)}
                  className={`w-full rounded-xl border px-4 py-3 text-sm outline-none ${theme.input}`}
                >
                  <option value="10">10 jobs</option>
                  <option value="20">20 jobs</option>
                  <option value="30">30 jobs</option>
                  <option value="50">50 jobs</option>
                </select>
              </label>

              <div className="flex flex-wrap items-center gap-3 pt-1 md:col-span-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-950/30 transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? "Searching jobs..." : "Search jobs"}
                </button>
                <span className={`text-xs ${theme.muted}`}>
                  Initial provider: Remotive · Remote roles
                </span>
              </div>
            </form>
          </section>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
            >
              {error}
            </div>
          )}

          {result && (
            <section className="mt-8">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold">Search results</h2>
                  <p className={`mt-1 text-sm ${theme.muted}`}>
                    {result.total} {result.total === 1 ? "opportunity" : "opportunities"} found
                    {result.search_term ? ` for “${result.search_term}”` : ""}.
                  </p>
                </div>
                {result.resume_matching_enabled && (
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-400">
                    AI resume matching enabled
                  </span>
                )}
              </div>

              {result.source_notice && (
                <div className={`mb-4 rounded-xl border p-4 text-xs leading-6 ${theme.panel} ${theme.muted}`}>
                  {result.source_notice}
                  {result.source_url && (
                    <>
                      {" "}
                      <a
                        href={result.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-violet-400 underline underline-offset-2"
                      >
                        View source
                      </a>
                    </>
                  )}
                </div>
              )}

              {jobs.length === 0 ? (
                <div className={`rounded-2xl border p-8 text-center ${theme.panel}`}>
                  <div className="mb-2 text-3xl">⌕</div>
                  <h3 className="font-semibold">No matching jobs found</h3>
                  <p className={`mt-1 text-sm ${theme.muted}`}>
                    Try a broader keyword or remove the location filter.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {jobs.map((job, index) => {
                    const expanded = expandedJob === job.id;
                    const score = job.overall_match_percentage;
                    return (
                      <article
                        key={`${job.id}-${index}`}
                        className={`rounded-2xl border p-5 transition hover:border-violet-500/40 ${theme.panel}`}
                      >
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start gap-3">
                              {job.company_logo ? (
                                // The provider supplies this image URL.
                                <img
                                  src={job.company_logo}
                                  alt=""
                                  className="h-11 w-11 shrink-0 rounded-xl border border-zinc-700 bg-white object-contain p-1"
                                  onError={(event) => {
                                    event.currentTarget.style.display = "none";
                                  }}
                                />
                              ) : (
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-lg font-bold text-violet-400">
                                  {job.company?.charAt(0)?.toUpperCase() || "J"}
                                </div>
                              )}
                              <div className="min-w-0">
                                <h3 className="text-lg font-semibold leading-snug">
                                  {job.title}
                                </h3>
                                <p className={`mt-1 text-sm ${theme.muted}`}>
                                  {job.company || "Company not specified"}
                                </p>
                              </div>
                            </div>

                            <div className="mt-4 flex flex-wrap gap-2 text-xs">
                              <span className="rounded-lg border border-violet-500/30 bg-violet-500/10 px-2.5 py-1.5 font-semibold text-violet-400">
                                {job.source || "External source"}
                              </span>
                              {[job.location, job.work_mode, job.job_type, job.salary]
                                .filter(
                                  (item) =>
                                    Boolean(item) &&
                                    item !== "Not specified" &&
                                    item !== "Not disclosed"
                                )
                                .map((item, itemIndex) => (
                                  <span
                                    key={`${item}-${itemIndex}`}
                                    className={`rounded-lg px-2.5 py-1.5 ${theme.subtle}`}
                                  >
                                    {item}
                                  </span>
                                ))}
                              <span className={`rounded-lg px-2.5 py-1.5 ${theme.subtle}`}>
                                Posted: {formatDate(job.publication_date)}
                              </span>
                            </div>

                            {job.tags && job.tags.length > 0 && (
                              <div className="mt-3 flex flex-wrap gap-2">
                                {job.tags.slice(0, 8).map((tag) => (
                                  <span
                                    key={tag}
                                    className="rounded-full border border-violet-500/20 px-2.5 py-1 text-xs text-violet-300"
                                  >
                                    {tag}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="flex shrink-0 flex-row items-center gap-3 sm:flex-col sm:items-end">
                            {result.resume_matching_enabled &&
                              typeof score === "number" && (
                                <div className="text-left sm:text-right">
                                  <div className="text-2xl font-bold text-violet-400">
                                    {Math.round(score)}%
                                  </div>
                                  <div className={`text-[11px] ${theme.muted}`}>
                                    AI relevance
                                  </div>
                                </div>
                              )}
                            <div className="flex flex-col gap-2">
                              <a
                                href={job.apply_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-xl bg-violet-600 px-4 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-violet-500"
                              >
                                View & apply ↗
                              </a>
                              {job.source_url && (
                                <a
                                  href={job.source_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={`text-center text-[11px] ${theme.muted} underline underline-offset-2 hover:text-violet-400`}
                                >
                                  About {job.source || "job source"}
                                </a>
                              )}
                            </div>
                          </div>
                        </div>

                        {result.resume_matching_enabled && (
                          <div className={`mt-4 grid gap-3 border-t pt-4 sm:grid-cols-2 ${darkMode ? "border-zinc-800" : "border-zinc-200"}`}>
                            <div>
                              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                                Matching skills
                              </p>
                              <div className="flex flex-wrap gap-2">
                                {(job.matching_skills || []).length > 0 ? (
                                  job.matching_skills?.map((skill) => (
                                    <span
                                      key={skill}
                                      className="rounded-md bg-emerald-500/10 px-2 py-1 text-xs text-emerald-400"
                                    >
                                      {skill}
                                    </span>
                                  ))
                                ) : (
                                  <span className={`text-xs ${theme.muted}`}>No matching skills identified.</span>
                                )}
                              </div>
                            </div>
                            <div>
                              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
                                Skills to build
                              </p>
                              <div className="flex flex-wrap gap-2">
                                {(job.missing_skills || []).length > 0 ? (
                                  job.missing_skills?.map((skill) => (
                                    <span
                                      key={skill}
                                      className="rounded-md bg-amber-500/10 px-2 py-1 text-xs text-amber-400"
                                    >
                                      {skill}
                                    </span>
                                  ))
                                ) : (
                                  <span className={`text-xs ${theme.muted}`}>No additional skills identified.</span>
                                )}
                              </div>
                            </div>
                          </div>
                        )}

                        <div className={`mt-4 border-t pt-3 ${darkMode ? "border-zinc-800" : "border-zinc-200"}`}>
                          <button
                            type="button"
                            onClick={() => setExpandedJob(expanded ? null : job.id)}
                            className="text-xs font-semibold text-violet-400 hover:text-violet-300"
                          >
                            {expanded ? "Hide job description −" : "Read job description +"}
                          </button>
                          {expanded && (
                            <p className={`mt-3 whitespace-pre-line text-sm leading-7 ${theme.muted}`}>
                              {cleanDescription(job.description)}
                            </p>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              <p className={`mt-5 text-xs leading-6 ${theme.muted}`}>
                AI relevance is an estimate of how closely the listing matches the
                resume text and skills. It is not a probability of getting hired.
                Always review the employer’s original listing and verify its details
                before applying.
              </p>
            </section>
          )}

          {!result && !loading && !error && searched && (
            <p className={`mt-6 text-center text-sm ${theme.muted}`}>
              Search finished. No result data was returned.
            </p>
          )}

          {!searched && (
            <div className={`mt-6 rounded-2xl border border-dashed p-8 text-center ${darkMode ? "border-zinc-800" : "border-zinc-300"}`}>
              <div className="mb-3 text-3xl">✦</div>
              <h3 className="font-semibold">Your next opportunity starts here</h3>
              <p className={`mx-auto mt-2 max-w-lg text-sm ${theme.muted}`}>
                Enter a role such as Python Developer, Full Stack Developer, or AI
                Engineer. Search without a resume, or add your Resume ID for AI
                relevance scoring.
              </p>
            </div>
          )}

          <footer className={`mt-10 border-t py-5 text-center text-xs ${darkMode ? "border-zinc-800 text-zinc-600" : "border-zinc-200 text-zinc-500"}`}>
            CareerGraph AI · Job listings are provided by external sources.
          </footer>
        </div>
      </main>
    </div>
  );
}
