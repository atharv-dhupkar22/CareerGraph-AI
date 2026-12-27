
"use client";

import { useEffect, useState } from "react";
import Sidebar from "@/components/Sidebar";

interface CareerRecommendation {
  role: string;
  match_percentage: number;
  semantic_similarity: number;
  skill_match_percentage: number;
  matching_skills: string[];
  missing_skills: string[];
}

interface CareerResponse {
  resume_id?: number;
  recommendations: CareerRecommendation[];
  roadmap?: {
    target_role?: string;
    message?: string;
    roadmap?: {
      days_30?: unknown[];
      days_60?: unknown[];
      days_90?: unknown[];
    };
  };
}

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

export default function CareerPaths() {
  const [darkMode, setDarkMode] = useState(false);
  const [themeLoaded, setThemeLoaded] = useState(false);
  const [resumeId, setResumeId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<CareerResponse | null>(null);

  useEffect(() => {
    const savedTheme = localStorage.getItem("careergraph-theme");
    setDarkMode(savedTheme === "dark");
    setThemeLoaded(true);

    const params = new URLSearchParams(window.location.search);
    const id = params.get("resume_id");

    if (id) {
      setResumeId(id);
    }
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
  const border = darkMode ? "border-[#303030]" : "border-neutral-200";
  const secondary = darkMode ? "text-neutral-400" : "text-neutral-500";
  const muted = darkMode ? "text-neutral-500" : "text-neutral-400";

  async function getRecommendations() {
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
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("resume_id", resumeId.trim());

      const response = await fetch(
        `${API_URL}/api/v1/career/recommend`,
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to generate career recommendations."
        );
      }

      if (!Array.isArray(data.recommendations)) {
        throw new Error(
          "The backend response does not contain career recommendations."
        );
      }

      setResult(data as CareerResponse);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Something went wrong.";

      if (
        message.toLowerCase().includes("failed to fetch") ||
        message.toLowerCase().includes("networkerror")
      ) {
        setError(
          "Cannot connect to the CareerGraph AI backend. Please check that the deployed backend is running and CORS is configured."
        );
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  }

  function formatPercentage(value: number) {
    const number = Number(value);

    if (!Number.isFinite(number)) return "0%";

    return `${Math.round(number)}%`;
  }

  function ScoreBar({
    value,
    label,
  }: {
    value: number;
    label: string;
  }) {
    const safeValue = Math.min(100, Math.max(0, Number(value) || 0));

    return (
      <div>
        <div className="mb-2 flex justify-between text-xs">
          <span className={secondary}>{label}</span>
          <span className="font-semibold">
            {formatPercentage(safeValue)}
          </span>
        </div>

        <div
          className={`h-2 w-full overflow-hidden ${
            darkMode ? "bg-[#303030]" : "bg-neutral-100"
          }`}
        >
          <div
            className={`h-full transition-all duration-700 ${
              darkMode ? "bg-white" : "bg-black"
            }`}
            style={{ width: `${safeValue}%` }}
          />
        </div>
      </div>
    );
  }

  return (
    <main className={`min-h-screen ${bg} transition-colors duration-300`}>
      <Sidebar />

      <section className={`min-w-0 flex-1 md:ml-[250px] ${bg}`}>
        <header
          className={`flex h-[76px] items-center justify-between border-b px-5 md:px-10 ${border} ${panel}`}
        >
          <div>
            <p className={`text-[11px] ${muted}`}>
              Workspace / Career Paths
            </p>
            <h2 className="mt-1 text-sm font-semibold">
              Career Recommendations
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
          <section className="mb-10">
            <p
              className={`text-[11px] font-semibold uppercase tracking-[3px] ${muted}`}
            >
              AI-powered career discovery
            </p>

            <h1 className="mt-4 text-4xl font-semibold tracking-[-1.5px] md:text-5xl">
              Find your next
              <br />
              <span className={muted}>career direction.</span>
            </h1>

            <p className={`mt-5 max-w-xl text-sm leading-7 ${secondary}`}>
              Discover career roles that align with your existing skills.
              CareerGraph AI evaluates your resume and identifies the skills
              you need to develop.
            </p>
          </section>

          <section className={`border p-6 md:p-8 ${border} ${panel}`}>
            <h2 className="text-base font-semibold">
              Generate career recommendations
            </h2>

            <p className={`mt-2 text-xs leading-6 ${secondary}`}>
              Enter the Resume ID generated after uploading your resume.
            </p>

            <div className="mt-6 grid gap-4 md:grid-cols-[1fr_auto]">
              <input
                type="text"
                inputMode="numeric"
                placeholder="Enter your Resume ID (e.g. 7)"
                value={resumeId}
                onChange={(event) => setResumeId(event.target.value)}
                className={`w-full border px-4 py-4 text-sm outline-none focus:border-neutral-500 ${
                  darkMode
                    ? "border-[#303030] bg-[#111111] text-white placeholder:text-neutral-600"
                    : "border-neutral-200 bg-white text-black placeholder:text-neutral-400"
                }`}
              />

              <button
                onClick={getRecommendations}
                disabled={loading}
                className={`px-7 py-4 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  darkMode
                    ? "bg-white text-black hover:bg-neutral-300"
                    : "bg-black text-white hover:bg-neutral-700"
                }`}
              >
                {loading
                  ? "Finding career paths..."
                  : "Find career paths →"}
              </button>
            </div>

            {error && (
              <div className="mt-5 border border-red-400 p-4 text-sm text-red-500">
                {error}
              </div>
            )}
          </section>

          {result && (
            <section className="mt-12">
              <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p
                    className={`text-[10px] uppercase tracking-[2px] ${muted}`}
                  >
                    Analysis completed
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold">
                    Recommended career paths
                  </h2>
                  <p className={`mt-2 text-xs ${secondary}`}>
                    Based on Resume ID #{result.resume_id ?? resumeId}
                  </p>
                </div>

                <span
                  className={`border px-3 py-2 text-[10px] font-semibold ${border}`}
                >
                  {result.recommendations.length} ROLES FOUND
                </span>
              </div>

              {result.recommendations.length === 0 ? (
                <div className={`border p-8 text-center ${border} ${panel}`}>
                  <h3 className="font-semibold">No recommendations found</h3>
                  <p className={`mt-2 text-sm ${secondary}`}>
                    Try another resume with more extracted skills.
                  </p>
                </div>
              ) : (
                <div className="grid gap-6 lg:grid-cols-2">
                  {result.recommendations.map((career, index) => (
                    <article
                      key={`${career.role}-${index}`}
                      className={`border p-6 transition hover:-translate-y-1 ${border} ${panel}`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p
                            className={`text-[10px] uppercase tracking-[2px] ${muted}`}
                          >
                            Career option{" "}
                            {String(index + 1).padStart(2, "0")}
                          </p>

                          <h3 className="mt-3 text-xl font-semibold">
                            {career.role}
                          </h3>
                        </div>

                        <div className="text-right">
                          <p className={`text-[10px] ${muted}`}>
                            Overall match
                          </p>
                          <p className="mt-1 text-3xl font-semibold">
                            {formatPercentage(career.match_percentage)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-7 space-y-5">
                        <ScoreBar
                          label="Semantic similarity"
                          value={career.semantic_similarity}
                        />

                        <ScoreBar
                          label="Skill match"
                          value={career.skill_match_percentage}
                        />
                      </div>

                      <div className="mt-7 border-t pt-5">
                        <p className="text-xs font-semibold">
                          Your matching skills
                        </p>

                        {career.matching_skills?.length > 0 ? (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {career.matching_skills.map((skill) => (
                              <span
                                key={skill}
                                className={`border px-3 py-2 text-[11px] ${border}`}
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p className={`mt-3 text-xs ${muted}`}>
                            No matching skills identified.
                          </p>
                        )}
                      </div>

                      <div className="mt-6">
                        <p className="text-xs font-semibold">
                          Skills to improve
                        </p>

                        {career.missing_skills?.length > 0 ? (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {career.missing_skills.map((skill) => (
                              <span
                                key={skill}
                                className={`border border-dashed px-3 py-2 text-[11px] ${border} ${secondary}`}
                              >
                                + {skill}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p className={`mt-3 text-xs ${secondary}`}>
                            No missing skills identified for this role.
                          </p>
                        )}
                      </div>

                      <div className={`mt-7 border-t pt-5 ${border}`}>
                        <a
                          href={`/roadmap?resume_id=${result.resume_id ?? resumeId}&role=${encodeURIComponent(career.role)}`}
                          className={`block w-full border px-4 py-3 text-center text-xs font-semibold transition ${
                            darkMode
                              ? "border-white text-white hover:bg-white hover:text-black"
                              : "border-black text-black hover:bg-black hover:text-white"
                          }`}
                        >
                          View learning roadmap →
                        </a>
                      </div>
                    </article>
                  ))}
                </div>
              )}

              <div className={`mt-8 border p-5 ${border} ${panel}`}>
                <p className="text-xs font-semibold">
                  How to interpret your scores
                </p>
                <p className={`mt-2 text-xs leading-6 ${secondary}`}>
                  These percentages are algorithmic similarity and skill
                  coverage scores based on your resume and the role
                  descriptions. They are not probabilities of getting hired.
                </p>
              </div>
            </section>
          )}

          {!result && !loading && (
            <section className={`mt-10 border p-8 text-center ${border}`}>
              <div className="text-3xl">◇</div>
              <h3 className="mt-4 text-base font-semibold">
                Your career journey starts here
              </h3>
              <p
                className={`mx-auto mt-2 max-w-md text-xs leading-6 ${secondary}`}
              >
                Generate recommendations to discover suitable career roles,
                compare your skills and identify areas to improve.
              </p>
            </section>
          )}

          <footer
            className={`mt-16 border-t pt-6 text-center text-[10px] ${border} ${muted}`}
          >
            CareerGraph AI · Intelligent Career Navigator
          </footer>
        </div>
      </section>
    </main>
  );
}
