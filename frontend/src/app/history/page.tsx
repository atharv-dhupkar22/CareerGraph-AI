
"use client";

import { useEffect, useState } from "react";
import Sidebar from "@/components/Sidebar";

const API_URL = "http://127.0.0.1:8000";


interface MatchAnalysis {
  id?: number;
  analysis_id?: number;
  job_title?: string;
  overall_match_percentage?: number;
  match_percentage?: number;
  semantic_similarity?: number;
  skill_match_percentage?: number;
  matching_skills?: string[];
  missing_skills?: string[];
  created_at?: string;
}

interface CareerRecommendation {
  id?: number;
  role?: string;
  target_role?: string;
  match_percentage?: number;
  semantic_similarity?: number;
  skill_match_percentage?: number;
  matching_skills?: string[];
  missing_skills?: string[];
  created_at?: string;
}

interface Roadmap {
  id?: number;
  target_role?: string;
  message?: string;
  created_at?: string;
}

interface MatchingResponse {
  analyses?: MatchAnalysis[];
  history?: MatchAnalysis[];
  results?: MatchAnalysis[];
}

interface CareerResponse {
  recommendations?: CareerRecommendation[];
  roadmaps?: Roadmap[];
}

export default function AnalysisHistory() {
  const [darkMode, setDarkMode] = useState(false);
  const [themeLoaded, setThemeLoaded] = useState(false);

  const [resumeId, setResumeId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [matches, setMatches] = useState<MatchAnalysis[]>([]);
  const [careers, setCareers] = useState<CareerRecommendation[]>([]);
  const [roadmaps, setRoadmaps] = useState<Roadmap[]>([]);
  const [searched, setSearched] = useState(false);

  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const [downloadSuccess, setDownloadSuccess] = useState("");

  useEffect(() => {
    const savedTheme = localStorage.getItem("careergraph-theme");
    setDarkMode(savedTheme === "dark");
    setThemeLoaded(true);

    const params = new URLSearchParams(window.location.search);
    const id = params.get("resume_id");

    if (id) setResumeId(id);
  }, []);

  useEffect(() => {
    if (themeLoaded) {
      localStorage.setItem(
        "careergraph-theme",
        darkMode ? "dark" : "light"
      );
    }
  }, [darkMode, themeLoaded]);

  const bg = darkMode
    ? "bg-[#111111] text-white"
    : "bg-white text-[#171717]";

  const panel = darkMode ? "bg-[#191919]" : "bg-white";

  const border = darkMode
    ? "border-[#303030]"
    : "border-neutral-200";

  const secondary = darkMode
    ? "text-neutral-400"
    : "text-neutral-500";

  const muted = darkMode
    ? "text-neutral-500"
    : "text-neutral-400";

  function getArray<T>(
    data: Record<string, unknown>,
    keys: string[]
  ): T[] {
    for (const key of keys) {
      if (Array.isArray(data[key])) {
        return data[key] as T[];
      }
    }

    return [];
  }

  async function loadHistory() {
    if (!resumeId.trim()) {
      setError("Please enter your Resume ID.");
      return;
    }

    if (!/^\d+$/.test(resumeId.trim())) {
      setError("Resume ID must contain numbers only.");
      return;
    }

    setLoading(true);
    setError("");
    setDownloadError("");
    setDownloadSuccess("");
    setMatches([]);
    setCareers([]);
    setRoadmaps([]);
    setSearched(false);

    try {
      const id = resumeId.trim();

      const [matchingResponse, careerResponse] =
        await Promise.all([
          fetch(`${API_URL}/api/v1/matching/history/${id}`),
          fetch(`${API_URL}/api/v1/career/history/${id}`),
        ]);

      const matchingData = await matchingResponse.json();
      const careerData = await careerResponse.json();

      if (!matchingResponse.ok) {
        throw new Error(
          matchingData.detail ||
          "Unable to retrieve job matching history."
        );
      }

      if (!careerResponse.ok) {
        throw new Error(
          careerData.detail ||
          "Unable to retrieve career history."
        );
      }

      const matching = matchingData as MatchingResponse;
      const career = careerData as CareerResponse;

      const matchingRecords = getArray<MatchAnalysis>(
        matching as unknown as Record<string, unknown>,
        ["analyses", "history", "results"]
      );

      const careerRecords = getArray<CareerRecommendation>(
        career as unknown as Record<string, unknown>,
        ["recommendations"]
      );

      const roadmapRecords = getArray<Roadmap>(
        career as unknown as Record<string, unknown>,
        ["roadmaps"]
      );

      setMatches(matchingRecords);
      setCareers(careerRecords);
      setRoadmaps(roadmapRecords);
      setSearched(true);

    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Something went wrong.";

      if (message.toLowerCase().includes("failed to fetch")) {
        setError(
          "Cannot connect to FastAPI. Check that your backend is running and CORS is configured."
        );
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  }

  async function downloadReport() {
    if (!resumeId.trim()) return;

    setDownloading(true);
    setDownloadError("");
    setDownloadSuccess("");

    try {
      const response = await fetch(
        `${API_URL}/api/v1/reports/resume/${resumeId.trim()}`
      );

      if (!response.ok) {
        let message = "Unable to generate your PDF report.";

        try {
          const data = await response.json();
          message = data.detail || message;
        } catch {
          // Keep the default error message.
        }

        throw new Error(message);
      }

      const blob = await response.blob();

      if (!blob.size) {
        throw new Error("The generated PDF is empty.");
      }

      const contentType = response.headers.get("content-type");

      if (contentType && !contentType.includes("application/pdf")) {
        throw new Error("The server did not return a PDF file.");
      }

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `CareerGraph_AI_Report_${resumeId.trim()}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);

      setDownloadSuccess("Your career report has been downloaded successfully.");

    } catch (err) {
      setDownloadError(
        err instanceof Error
          ? err.message
          : "Unable to download the PDF report."
      );
    } finally {
      setDownloading(false);
    }
  }

  function formatDate(date?: string) {
    if (!date) return "Date unavailable";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
      return "Date unavailable";
    }

    return parsed.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function percentage(value?: number) {
    const number = Number(value);

    return Number.isFinite(number)
      ? `${Math.round(number)}%`
      : "N/A";
  }

  return (
    <main className={`min-h-screen ${bg} transition-colors duration-300 md:flex`}>
      <Sidebar />
{/* Main */}
      <section className={`min-w-0 flex-1 md:ml-[250px] ${bg}`}>
        <header
          className={`flex h-[76px] items-center justify-between border-b px-5 md:px-10 ${border} ${panel}`}
        >
          <div>
            <p className={`text-[11px] ${muted}`}>
              Workspace / Analysis History
            </p>
            <h2 className="mt-1 text-sm font-semibold">
              Previous Analyses
            </h2>
          </div>

          <button
            onClick={() => setDarkMode(!darkMode)}
            className={`flex items-center gap-2 border px-3 py-2 text-xs ${border}`}
          >
            {darkMode ? "☀ Light mode" : "☾ Dark mode"}
          </button>
        </header>

        <div className="mx-auto max-w-[1100px] px-5 py-10 md:px-10">
          {/* Heading */}
          <section className="mb-10">
            <p className={`text-[11px] font-semibold uppercase tracking-[3px] ${muted}`}>
              Your activity and progress
            </p>

            <h1 className="mt-4 text-4xl font-semibold tracking-[-1.5px] md:text-5xl">
              Your career
              <br />
              <span className={muted}>
                analysis history.
              </span>
            </h1>

            <p className={`mt-5 max-w-xl text-sm leading-7 ${secondary}`}>
              Access your previously saved job matching analyses,
              career recommendations and learning roadmaps.
            </p>
          </section>

          {/* Search */}
          <section className={`border p-6 md:p-8 ${border} ${panel}`}>
            <h2 className="text-base font-semibold">
              Retrieve your history
            </h2>

            <p className={`mt-2 text-xs ${secondary}`}>
              Enter the Resume ID associated with your saved analyses.
            </p>

            <div className="mt-6 grid gap-4 md:grid-cols-[1fr_auto]">
              <input
                type="text"
                inputMode="numeric"
                value={resumeId}
                onChange={(event) => setResumeId(event.target.value)}
                placeholder="Enter Resume ID"
                className={`w-full border px-4 py-4 text-sm outline-none focus:border-neutral-500 ${
                  darkMode
                    ? "border-[#303030] bg-[#111111] text-white"
                    : "border-neutral-200 bg-white text-black"
                }`}
              />

              <button
                onClick={loadHistory}
                disabled={loading}
                className={`px-7 py-4 text-xs font-semibold transition disabled:opacity-50 ${
                  darkMode
                    ? "bg-white text-black hover:bg-neutral-300"
                    : "bg-black text-white hover:bg-neutral-700"
                }`}
              >
                {loading ? "Retrieving history..." : "View history →"}
              </button>
            </div>

            {error && (
              <div className="mt-5 border border-red-400 p-4 text-sm text-red-500">
                {error}
              </div>
            )}
          </section>

          {/* Results */}
          {searched && (
            <section className="mt-12 space-y-10">
              {/* Summary and PDF Download */}
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                <div>
                  <p className={`text-[10px] uppercase tracking-[2px] ${muted}`}>
                    History retrieved
                  </p>

                  <h2 className="mt-2 text-2xl font-semibold">
                    Resume #{resumeId}
                  </h2>
                </div>

                <button
                  onClick={downloadReport}
                  disabled={downloading}
                  className={`flex items-center justify-center gap-3 px-6 py-4 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                    darkMode
                      ? "bg-white text-black hover:bg-neutral-300"
                      : "bg-black text-white hover:bg-neutral-700"
                  }`}
                >
                  <span>↓</span>
                  {downloading
                    ? "Generating PDF..."
                    : "Download PDF Report"}
                </button>
              </div>

              {downloadError && (
                <div className="border border-red-400 p-4 text-sm text-red-500">
                  {downloadError}
                </div>
              )}

              {downloadSuccess && (
                <div className={`border p-4 text-sm ${border} ${secondary}`}>
                  ✓ {downloadSuccess}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-3">
                {[
                  {
                    label: "Job analyses",
                    value: matches.length,
                  },
                  {
                    label: "Career recommendations",
                    value: careers.length,
                  },
                  {
                    label: "Saved roadmaps",
                    value: roadmaps.length,
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className={`border p-6 ${border} ${panel}`}
                  >
                    <p className={`text-xs ${secondary}`}>
                      {item.label}
                    </p>

                    <p className="mt-3 text-3xl font-semibold">
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Job Matching History */}
              <section>
                <div className="mb-5">
                  <h2 className="text-xl font-semibold">
                    Job matching history
                  </h2>
                  <p className={`mt-2 text-xs ${secondary}`}>
                    Previously analyzed job descriptions.
                  </p>
                </div>

                {matches.length > 0 ? (
                  <div className="space-y-4">
                    {matches.map((item, index) => (
                      <article
                        key={item.id ?? item.analysis_id ?? index}
                        className={`border p-6 ${border} ${panel}`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div>
                            <p className={`text-[10px] uppercase tracking-[2px] ${muted}`}>
                              Analysis #{item.id ?? item.analysis_id ?? index + 1}
                            </p>

                            <h3 className="mt-2 text-base font-semibold">
                              {item.job_title || "Job analysis"}
                            </h3>

                            <p className={`mt-2 text-xs ${secondary}`}>
                              {formatDate(item.created_at)}
                            </p>
                          </div>

                          <div className="text-right">
                            <p className={`text-[10px] ${muted}`}>
                              Overall match
                            </p>

                            <p className="mt-1 text-3xl font-semibold">
                              {percentage(
                                item.overall_match_percentage ??
                                item.match_percentage
                              )}
                            </p>
                          </div>
                        </div>

                        <div className={`mt-6 grid gap-5 border-t pt-5 sm:grid-cols-2 ${border}`}>
                          <div>
                            <p className={`text-xs ${secondary}`}>
                              Semantic similarity
                            </p>
                            <p className="mt-2 text-lg font-semibold">
                              {percentage(item.semantic_similarity)}
                            </p>
                          </div>

                          <div>
                            <p className={`text-xs ${secondary}`}>
                              Skill match
                            </p>
                            <p className="mt-2 text-lg font-semibold">
                              {percentage(item.skill_match_percentage)}
                            </p>
                          </div>
                        </div>

                        <div className="mt-5 grid gap-5 sm:grid-cols-2">
                          <div>
                            <p className="text-xs font-semibold">
                              Matching skills
                            </p>
                            <div className="mt-3 flex flex-wrap gap-2">
                              {(item.matching_skills ?? []).map((skill) => (
                                <span
                                  key={skill}
                                  className={`border px-3 py-2 text-[10px] ${border}`}
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div>
                            <p className="text-xs font-semibold">
                              Missing skills
                            </p>
                            <div className="mt-3 flex flex-wrap gap-2">
                              {(item.missing_skills ?? []).map((skill) => (
                                <span
                                  key={skill}
                                  className={`border border-dashed px-3 py-2 text-[10px] ${border} ${secondary}`}
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className={`border p-6 text-sm ${border} ${secondary}`}>
                    No saved job matching analyses found.
                  </p>
                )}
              </section>

              {/* Career History */}
              <section>
                <div className="mb-5">
                  <h2 className="text-xl font-semibold">
                    Career recommendations
                  </h2>
                  <p className={`mt-2 text-xs ${secondary}`}>
                    Your previously generated career paths.
                  </p>
                </div>

                {careers.length > 0 ? (
                  <div className="grid gap-4 md:grid-cols-2">
                    {careers.map((item, index) => (
                      <article
                        key={`${item.id ?? index}-${item.role ?? item.target_role}`}
                        className={`border p-6 ${border} ${panel}`}
                      >
                        <p className={`text-[10px] uppercase tracking-[2px] ${muted}`}>
                          Career option {index + 1}
                        </p>

                        <div className="mt-3 flex items-center justify-between gap-3">
                          <h3 className="text-base font-semibold">
                            {item.role ?? item.target_role ?? "Career role"}
                          </h3>

                          <span className="text-xl font-semibold">
                            {percentage(item.match_percentage)}
                          </span>
                        </div>

                        <div className="mt-5">
                          <p className="text-xs font-semibold">
                            Matching skills
                          </p>

                          <div className="mt-3 flex flex-wrap gap-2">
                            {(item.matching_skills ?? []).map((skill) => (
                              <span
                                key={skill}
                                className={`border px-3 py-2 text-[10px] ${border}`}
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="mt-5">
                          <p className="text-xs font-semibold">
                            Missing skills
                          </p>

                          <div className="mt-3 flex flex-wrap gap-2">
                            {(item.missing_skills ?? []).map((skill) => (
                              <span
                                key={skill}
                                className={`border border-dashed px-3 py-2 text-[10px] ${border} ${secondary}`}
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className={`border p-6 text-sm ${border} ${secondary}`}>
                    No saved career recommendations found.
                  </p>
                )}
              </section>

              {/* Roadmap History */}
              <section>
                <div className="mb-5">
                  <h2 className="text-xl font-semibold">
                    Learning roadmap history
                  </h2>
                  <p className={`mt-2 text-xs ${secondary}`}>
                    Your saved learning plans.
                  </p>
                </div>

                {roadmaps.length > 0 ? (
                  <div className="space-y-3">
                    {roadmaps.map((item, index) => (
                      <div
                        key={item.id ?? index}
                        className={`flex flex-wrap items-center justify-between gap-4 border p-5 ${border} ${panel}`}
                      >
                        <div>
                          <h3 className="text-sm font-semibold">
                            {item.target_role || "Career learning roadmap"}
                          </h3>

                          <p className={`mt-2 text-xs ${secondary}`}>
                            {item.message || "Saved learning roadmap"}
                          </p>

                          <p className={`mt-2 text-[10px] ${muted}`}>
                            {formatDate(item.created_at)}
                          </p>
                        </div>

                        <a
                          href={`/roadmap?resume_id=${resumeId}&role=${encodeURIComponent(item.target_role || "")}`}
                          className={`border px-4 py-3 text-xs font-semibold ${border}`}
                        >
                          View roadmap →
                        </a>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className={`border p-6 text-sm ${border} ${secondary}`}>
                    No saved learning roadmaps found.
                  </p>
                )}
              </section>
            </section>
          )}

          {!searched && !loading && (
            <section className={`mt-10 border p-8 text-center ${border}`}>
              <div className="text-3xl">◷</div>

              <h3 className="mt-4 text-base font-semibold">
                Your analysis history lives here
              </h3>

              <p className={`mx-auto mt-2 max-w-md text-xs leading-6 ${secondary}`}>
                Enter your Resume ID to retrieve your previous job
                analyses, career recommendations and learning roadmaps.
              </p>
            </section>
          )}

          <footer className={`mt-16 border-t pt-6 text-center text-[10px] ${border} ${muted}`}>
            CareerGraph AI · Intelligent Career Navigator
          </footer>
        </div>
      </section>
    </main>
  );
}
