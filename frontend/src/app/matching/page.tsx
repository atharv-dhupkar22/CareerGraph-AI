
"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Sidebar from "@/components/Sidebar";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

interface MatchAnalysis {
  semantic_similarity: number;
  skill_match_percentage: number;
  overall_match_percentage: number;
  matching_skills: string[];
  missing_skills: string[];
}

interface MatchResponse {
  success: boolean;
  message: string;
  analysis_id: number;
  resume_id: number;
  filename?: string;
  analysis: MatchAnalysis;
}

function JobMatchingContent() {
  const searchParams = useSearchParams();

  const [darkMode, setDarkMode] = useState(false);
  const [themeLoaded, setThemeLoaded] = useState(false);
  const [resumeId, setResumeId] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<MatchResponse | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem("careergraph-theme");
    setDarkMode(saved === "dark");
    setThemeLoaded(true);

    const id = searchParams.get("resume_id");
    if (id) setResumeId(id);
  }, [searchParams]);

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
  const fieldBg = darkMode ? "bg-[#202020]" : "bg-white";

  async function analyzeJob() {
    setError("");
    setResult(null);

    if (
      !resumeId.trim() ||
      !Number.isInteger(Number(resumeId)) ||
      Number(resumeId) <= 0
    ) {
      setError("Please enter a valid positive Resume ID.");
      return;
    }

    if (!jobTitle.trim()) {
      setError("Please enter the job title.");
      return;
    }

    if (!jobDescription.trim()) {
      setError("Please enter the complete job description.");
      return;
    }

    if (jobDescription.length > 30000) {
      setError("Job description must not exceed 30,000 characters.");
      return;
    }

    setLoading(true);

    const formData = new FormData();
    formData.append("resume_id", resumeId);
    formData.append("job_title", jobTitle.trim());
    formData.append("job_description", jobDescription.trim());

    try {
      const response = await fetch(`${API_URL}/api/v1/matching/analyze`, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Job matching failed.");
      }

      setResult(data as MatchResponse);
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

  function ScoreCard({
    title,
    value,
    description,
  }: {
    title: string;
    value: number;
    description: string;
  }) {
    const score = Math.max(0, Math.min(100, Number(value) || 0));

    return (
      <div className={`border p-5 ${border} ${panel}`}>
        <p className={`text-xs ${secondary}`}>{title}</p>

        <h3 className="mt-5 text-3xl font-semibold tracking-tight">
          {score.toFixed(1)}%
        </h3>

        <div
          className={`mt-4 h-1.5 ${
            darkMode ? "bg-[#303030]" : "bg-neutral-100"
          }`}
        >
          <div
            className={`h-full ${darkMode ? "bg-white" : "bg-black"}`}
            style={{ width: `${score}%` }}
          />
        </div>

        <p className={`mt-3 text-[10px] ${muted}`}>{description}</p>
      </div>
    );
  }

  return (
    <main
      className={`min-h-screen ${bg} transition-colors duration-300`}
    >
      <Sidebar />

      <section className={`min-w-0 flex-1 md:ml-[250px] ${bg}`}>
        <header
          className={`flex h-[76px] items-center justify-between border-b px-5 md:px-10 ${border} ${panel}`}
        >
          <div>
            <p className={`text-[11px] ${muted}`}>
              Workspace / Job Matching
            </p>
            <h2 className="mt-1 text-sm font-semibold">AI Job Matching</h2>
          </div>

          <button
            onClick={() => setDarkMode(!darkMode)}
            className={`border px-3 py-2 text-xs ${border}`}
          >
            {darkMode ? "☀ Light mode" : "☾ Dark mode"}
          </button>
        </header>

        <div className="mx-auto max-w-[1100px] px-5 py-10 md:px-10">
          <section className="mb-10">
            <p
              className={`text-[11px] font-semibold uppercase tracking-[3px] ${muted}`}
            >
              Intelligent job compatibility
            </p>

            <h1 className="mt-4 text-4xl font-semibold tracking-[-1.5px] md:text-5xl">
              Find your right
              <br />
              <span className={muted}>career opportunity.</span>
            </h1>

            <p className={`mt-5 max-w-xl text-sm leading-7 ${secondary}`}>
              Compare your resume with a job description using semantic AI
              matching and skill-gap analysis.
            </p>
          </section>

          <section className={`border p-6 md:p-8 ${border} ${panel}`}>
            <div className="mb-7">
              <h2 className="text-base font-semibold">
                Job compatibility analysis
              </h2>
              <p className={`mt-2 text-xs ${muted}`}>
                Enter your resume ID and the job details below.
              </p>
            </div>

            <div className="space-y-6">
              <div>
                <label className="mb-2 block text-xs font-semibold">
                  Resume ID
                </label>

                <input
                  type="number"
                  min="1"
                  value={resumeId}
                  onChange={(e) => setResumeId(e.target.value)}
                  placeholder="Example: 1"
                  className={`w-full border px-4 py-3 text-sm outline-none focus:border-neutral-500 ${border} ${fieldBg}`}
                />

                <p className={`mt-2 text-[10px] ${muted}`}>
                  Use the Resume ID received after successful resume upload.
                </p>
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold">
                  Job title
                </label>

                <input
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="Example: Python Developer"
                  className={`w-full border px-4 py-3 text-sm outline-none focus:border-neutral-500 ${border} ${fieldBg}`}
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-xs font-semibold">
                    Job description
                  </label>
                  <span className={`text-[10px] ${muted}`}>
                    {jobDescription.length}/30000
                  </span>
                </div>

                <textarea
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  maxLength={30000}
                  rows={9}
                  placeholder="Paste the complete job description here, including responsibilities, technical skills, qualifications and experience requirements..."
                  className={`w-full resize-y border px-4 py-4 text-sm leading-6 outline-none focus:border-neutral-500 ${border} ${fieldBg}`}
                />
              </div>

              {error && (
                <div className="border border-red-400 p-4 text-sm text-red-500">
                  {error}
                </div>
              )}

              <button
                onClick={analyzeJob}
                disabled={loading}
                className={`w-full py-4 text-xs font-semibold transition disabled:opacity-50 ${
                  darkMode
                    ? "bg-white text-black hover:bg-neutral-300"
                    : "bg-black text-white hover:bg-neutral-700"
                }`}
              >
                {loading
                  ? "Analyzing compatibility..."
                  : "Analyze job compatibility →"}
              </button>

              <p className={`text-center text-[10px] ${muted}`}>
                Powered by Sentence Transformers and skill-gap analysis.
              </p>
            </div>
          </section>

          {result && (
            <section className="mt-10 space-y-7">
              <div className={`border p-6 md:p-8 ${border} ${panel}`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p
                      className={`text-[10px] uppercase tracking-[2px] ${muted}`}
                    >
                      Analysis completed
                    </p>
                    <h2 className="mt-2 text-xl font-semibold">
                      Job compatibility report
                    </h2>
                  </div>

                  <span className="border border-neutral-400 px-3 py-2 text-[10px] font-semibold">
                    SAVED · #{result.analysis_id}
                  </span>
                </div>

                <div className="mt-8 border-t pt-7">
                  <p className={`text-xs ${secondary}`}>
                    Overall compatibility
                  </p>

                  <div className="mt-3 flex flex-wrap items-end gap-3">
                    <h3 className="text-6xl font-semibold tracking-tight">
                      {Number(
                        result.analysis.overall_match_percentage
                      ).toFixed(1)}
                      <span className="text-2xl">%</span>
                    </h3>
                    <p className={`pb-2 text-xs ${muted}`}>
                      Resume ID: #{result.resume_id}
                    </p>
                  </div>

                  <p className={`mt-3 text-xs leading-6 ${secondary}`}>
                    This is a calculated resume-to-job compatibility score,
                    not a probability of getting hired.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <ScoreCard
                  title="Semantic similarity"
                  value={result.analysis.semantic_similarity}
                  description="Meaning-based resume and job comparison."
                />

                <ScoreCard
                  title="Skill match"
                  value={result.analysis.skill_match_percentage}
                  description="Coverage of recognized job skills."
                />
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className={`border p-6 ${border} ${panel}`}>
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold">
                      Matching skills
                    </h3>
                    <span className={`text-xs ${muted}`}>
                      {result.analysis.matching_skills.length} found
                    </span>
                  </div>

                  {result.analysis.matching_skills.length > 0 ? (
                    <div className="mt-5 flex flex-wrap gap-2">
                      {result.analysis.matching_skills.map((skill) => (
                        <span
                          key={skill}
                          className={`border px-3 py-2 text-xs ${border}`}
                        >
                          ✓ {skill}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className={`mt-5 text-xs ${muted}`}>
                      No matching skills identified.
                    </p>
                  )}
                </div>

                <div className={`border p-6 ${border} ${panel}`}>
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold">Missing skills</h3>
                    <span className={`text-xs ${muted}`}>
                      {result.analysis.missing_skills.length} identified
                    </span>
                  </div>

                  {result.analysis.missing_skills.length > 0 ? (
                    <div className="mt-5 flex flex-wrap gap-2">
                      {result.analysis.missing_skills.map((skill) => (
                        <span
                          key={skill}
                          className={`border px-3 py-2 text-xs ${border}`}
                        >
                          + {skill}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className={`mt-5 text-xs ${muted}`}>
                      No missing skills identified.
                    </p>
                  )}
                </div>
              </div>

              <div className={`border p-6 ${border} ${panel}`}>
                <h3 className="text-sm font-semibold">Your next step</h3>

                <p className={`mt-2 text-xs leading-6 ${secondary}`}>
                  Review your missing skills and use your career roadmap to
                  plan what to learn next.
                </p>

                <div className="mt-5 flex flex-wrap gap-3">
                  <a
                    href={`/careers?resume_id=${result.resume_id}`}
                    className="bg-black px-5 py-3 text-xs font-semibold text-white dark:bg-white dark:text-black"
                  >
                    Explore career paths →
                  </a>

                  <a
                    href={`/history?resume_id=${result.resume_id}`}
                    className={`border px-5 py-3 text-xs font-semibold ${border}`}
                  >
                    View analysis history
                  </a>
                </div>
              </div>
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

export default function JobMatching() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-white text-black dark:bg-black dark:text-white">
          Loading Job Matching...
        </div>
      }
    >
      <JobMatchingContent />
    </Suspense>
  );
}
