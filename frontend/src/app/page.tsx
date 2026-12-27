
"use client";

import Link from "next/link";
import Sidebar from "@/components/Sidebar";
import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL;



interface DashboardStatistics {
  total_resumes: number;
  total_analyses: number;
  total_recommendations: number;
  total_roadmaps: number;
}

interface Skill {
  name: string;
}

interface Activity {
  type: string;
  title: string;
  detail: string;
  record_id: number;
  created_at: string | null;
}

interface DashboardData {
  success: boolean;
  statistics: DashboardStatistics;
  latest_resume: {
    resume_id: number;
    filename: string;
    created_at: string | null;
  } | null;
  skill_profile: Skill[];
  recent_activities: Activity[];
}



export default function Home() {
  const [darkMode, setDarkMode] = useState(false);
  const [themeLoaded, setThemeLoaded] = useState(false);

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const savedTheme = localStorage.getItem("careergraph-theme");
    setDarkMode(savedTheme === "dark");
    setThemeLoaded(true);
  }, []);

  useEffect(() => {
    if (themeLoaded) {
      localStorage.setItem(
        "careergraph-theme",
        darkMode ? "dark" : "light"
      );
    }
  }, [darkMode, themeLoaded]);

  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      try {
        setLoading(true);
        setError("");

        if (!API_URL) {
          throw new Error(
            "NEXT_PUBLIC_API_URL is not configured. Add it to frontend/.env.local and restart the development server."
          );
        }

        const response = await fetch(
          `${API_URL}/api/v1/dashboard/overview`,
          { cache: "no-store" }
        );

        if (!response.ok) {
          throw new Error(
            `Dashboard API returned status ${response.status}`
          );
        }

        const data: DashboardData = await response.json();

        if (!data.success || !data.statistics) {
          throw new Error("Invalid dashboard response.");
        }

        if (!cancelled) {
          setDashboard(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load dashboard information."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, []);

  const toggleTheme = () => {
    setDarkMode((current) => !current);
  };

  const pageBg = darkMode
    ? "bg-[#111111] text-white"
    : "bg-white text-[#171717]";

  const panelBg = darkMode ? "bg-[#191919]" : "bg-white";
  const borderColor = darkMode
    ? "border-[#303030]"
    : "border-neutral-200";
  const secondaryText = darkMode
    ? "text-neutral-400"
    : "text-neutral-500";
  const mutedText = darkMode
    ? "text-neutral-500"
    : "text-neutral-400";
  const hoverBg = darkMode
    ? "hover:bg-[#242424]"
    : "hover:bg-neutral-50";

  const stats = [
    {
      title: "Resumes uploaded",
      value: dashboard?.statistics.total_resumes ?? 0,
      detail: "Total saved resumes",
    },
    {
      title: "Job analyses",
      value: dashboard?.statistics.total_analyses ?? 0,
      detail: "Completed job matches",
    },
    {
      title: "Career recommendations",
      value: dashboard?.statistics.total_recommendations ?? 0,
      detail: "Recommended career roles",
    },
    {
      title: "Learning roadmaps",
      value: dashboard?.statistics.total_roadmaps ?? 0,
      detail: "Personalized learning plans",
    },
  ];

  function formatDate(date: string | null) {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date unavailable";
    }

    return parsedDate.toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function getActivityIcon(type: string) {
    switch (type) {
      case "resume":
        return "↗";
      case "job_analysis":
        return "⌕";
      case "career":
        return "◇";
      case "roadmap":
        return "▤";
      default:
        return "•";
    }
  }

  return (
    <main className={`min-h-screen ${pageBg}`}>
      <Sidebar />

      {/* Main content */}
      <section
        className={`min-w-0 flex-1 transition-colors duration-300 md:ml-[250px] ${pageBg}`}
      >
        {/* Header */}
        <header
          className={`flex h-[76px] items-center justify-between border-b px-5 md:px-10 ${borderColor} ${panelBg}`}
        >
          <div>
            <p className={`text-[11px] ${mutedText}`}>
              Workspace / Overview
            </p>
            <h2 className="mt-1 text-sm font-semibold">Overview</h2>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={toggleTheme}
              aria-label={
                darkMode
                  ? "Switch to light mode"
                  : "Switch to dark mode"
              }
              className={`flex items-center gap-2 border px-3 py-2 text-xs transition ${borderColor} ${hoverBg}`}
            >
              <span className="text-base">
                {darkMode ? "☀" : "☾"}
              </span>
              <span className="hidden sm:inline">
                {darkMode ? "Light mode" : "Dark mode"}
              </span>
            </button>

            <div className="hidden text-right sm:block">
              <p className="text-xs font-semibold">Career Workspace</p>
              <p className={`mt-1 text-[10px] ${mutedText}`}>
                Personal dashboard
              </p>
            </div>

            <div
              className={`flex h-9 w-9 items-center justify-center rounded-full border text-xs font-semibold ${borderColor}`}
            >
              CG
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1450px] px-5 py-9 md:px-10 md:py-12">
          {/* Welcome */}
          <section className={`border-b pb-10 ${borderColor}`}>
            <p
              className={`text-[11px] font-semibold uppercase tracking-[3px] ${mutedText}`}
            >
              Your intelligent career companion
            </p>

            <div className="mt-5 flex flex-col justify-between gap-7 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <h1 className="text-4xl font-semibold leading-[1.15] tracking-[-2px] md:text-6xl">
                  Build a career
                  <br />
                  <span className={mutedText}>
                    without guesswork.
                  </span>
                </h1>

                <p
                  className={`mt-5 max-w-lg text-sm leading-7 ${secondaryText}`}
                >
                  Understand your strengths, discover the right
                  opportunities and create a clear roadmap to your
                  next career milestone.
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link
                  href="/resume"
                  className={`px-6 py-3 text-xs font-semibold transition ${
                    darkMode
                      ? "bg-white text-black hover:bg-neutral-300"
                      : "bg-black text-white hover:bg-neutral-700"
                  }`}
                >
                  Analyze resume →
                </Link>

                <Link
                  href="/matching"
                  className={`border px-6 py-3 text-xs font-semibold transition ${borderColor} ${hoverBg}`}
                >
                  Match a job
                </Link>
              </div>
            </div>
          </section>

          {/* Statistics */}
          <section className="mt-10">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-sm font-semibold">
                Dashboard statistics
              </h2>

              <span className={`text-[10px] uppercase tracking-widest ${mutedText}`}>
                Live database data
              </span>
            </div>

            {loading ? (
              <div className={`border p-8 text-sm ${borderColor} ${secondaryText}`}>
                Loading your dashboard statistics...
              </div>
            ) : (
              <div
                className={`grid grid-cols-1 border-l border-t sm:grid-cols-2 xl:grid-cols-4 ${borderColor}`}
              >
                {stats.map((stat) => (
                  <div
                    key={stat.title}
                    className={`border-b border-r p-6 transition ${borderColor} ${hoverBg}`}
                  >
                    <p className={`text-xs ${secondaryText}`}>
                      {stat.title}
                    </p>

                    <h3 className="mt-6 text-4xl font-semibold tracking-tight">
                      {stat.value.toLocaleString("en-IN")}
                    </h3>

                    <p className={`mt-2 text-[11px] ${mutedText}`}>
                      {stat.detail}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* API error */}
          {error && (
            <div
              className={`mt-6 border p-5 ${borderColor}`}
              role="alert"
            >
              <p className="text-sm font-semibold">
                Dashboard data unavailable
              </p>
              <p className={`mt-2 text-xs ${secondaryText}`}>
                {error}
              </p>
              <p className={`mt-2 text-xs ${mutedText}`}>
                Check that your FastAPI backend is running on port 8000.
              </p>
            </div>
          )}

          {/* Skills and quick actions */}
          <section className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-5">
            {/* Actual skill profile */}
            <div className="lg:col-span-3">
              <div
                className={`flex items-center justify-between border-b pb-5 ${borderColor}`}
              >
                <div>
                  <h2 className="text-sm font-semibold">
                    Extracted skill profile
                  </h2>

                  <p className={`mt-1 text-xs ${mutedText}`}>
                    Skills identified from your latest resume
                  </p>
                </div>

                <Link
                  href="/resume"
                  className="text-xs font-medium underline underline-offset-4"
                >
                  View analysis
                </Link>
              </div>

              {loading ? (
                <p className={`mt-7 text-xs ${secondaryText}`}>
                  Loading extracted skills...
                </p>
              ) : dashboard?.skill_profile?.length ? (
                <div className="mt-7 flex flex-wrap gap-2">
                  {dashboard.skill_profile.map((skill, index) => (
                    <span
                      key={`${skill.name}-${index}`}
                      className={`border px-4 py-2 text-xs ${borderColor}`}
                    >
                      {skill.name}
                    </span>
                  ))}
                </div>
              ) : (
                <div className={`mt-7 border p-6 ${borderColor}`}>
                  <p className="text-sm font-medium">
                    No extracted skills available
                  </p>
                  <p className={`mt-2 text-xs leading-6 ${secondaryText}`}>
                    Upload a resume to see the technical skills
                    identified by CareerGraph AI.
                  </p>
                  <Link
                    href="/resume"
                    className="mt-4 inline-block text-xs font-semibold underline underline-offset-4"
                  >
                    Upload your resume →
                  </Link>
                </div>
              )}

              {dashboard?.latest_resume && (
                <div className={`mt-8 border-t pt-5 ${borderColor}`}>
                  <p className={`text-[10px] uppercase tracking-widest ${mutedText}`}>
                    Latest uploaded resume
                  </p>
                  <p className="mt-2 text-sm font-semibold">
                    {dashboard.latest_resume.filename}
                  </p>
                  <p className={`mt-1 text-xs ${secondaryText}`}>
                    Resume ID: {dashboard.latest_resume.resume_id}
                  </p>
                </div>
              )}
            </div>

            {/* Quick actions */}
            <div className="lg:col-span-2">
              <div className={`border-b pb-5 ${borderColor}`}>
                <h2 className="text-sm font-semibold">
                  Quick actions
                </h2>

                <p className={`mt-1 text-xs ${mutedText}`}>
                  What would you like to work on?
                </p>
              </div>

              <div className="mt-2">
                {[
                  {
                    title: "Resume Analyzer",
                    detail: "Review your professional profile",
                    href: "/resume",
                    icon: "01",
                  },
                  {
                    title: "Job Matching",
                    detail: "Compare your resume with a job",
                    href: "/matching",
                    icon: "02",
                  },
                  {
                    title: "Career Paths",
                    detail: "Explore suitable career options",
                    href: "/careers",
                    icon: "03",
                  },
                  {
                    title: "Learning Roadmap",
                    detail: "Plan your next 90 days",
                    href: "/roadmap",
                    icon: "04",
                  },
                ].map((action) => (
                  <Link
                    key={action.title}
                    href={action.href}
                    className={`group flex w-full items-center gap-4 border-b py-5 text-left transition hover:px-2 ${borderColor} ${hoverBg}`}
                  >
                    <span className={`text-[11px] ${mutedText}`}>
                      {action.icon}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold">
                        {action.title}
                      </p>

                      <p className={`mt-1 text-[11px] ${mutedText}`}>
                        {action.detail}
                      </p>
                    </div>

                    <span
                      className={`transition group-hover:translate-x-1 ${mutedText}`}
                    >
                      →
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </section>

          {/* Recent activity */}
          <section className={`mt-14 border-t pt-8 ${borderColor}`}>
            <div className="mb-7 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold">
                  Recent activity
                </h2>

                <p className={`mt-1 text-xs ${mutedText}`}>
                  Your latest career activities from PostgreSQL
                </p>
              </div>

              <Link
                href="/history"
                className="text-xs underline underline-offset-4"
              >
                View history →
              </Link>
            </div>

            {loading ? (
              <p className={`py-6 text-xs ${secondaryText}`}>
                Loading recent activity...
              </p>
            ) : dashboard?.recent_activities?.length ? (
              <div className={`border-t ${borderColor}`}>
                {dashboard.recent_activities.map((activity) => (
                  <div
                    key={`${activity.type}-${activity.record_id}`}
                    className={`flex items-center gap-4 border-b py-5 ${borderColor}`}
                  >
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center border text-sm ${borderColor}`}
                    >
                      {getActivityIcon(activity.type)}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold">
                        {activity.title}
                      </p>

                      <p className={`mt-1 truncate text-[11px] ${mutedText}`}>
                        {activity.detail}
                      </p>
                    </div>

                    <span className={`shrink-0 text-right text-[10px] ${mutedText}`}>
                      {formatDate(activity.created_at)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className={`border-t py-8 text-center ${borderColor}`}>
                <p className="text-sm font-medium">
                  No recent activity
                </p>
                <p className={`mt-2 text-xs ${secondaryText}`}>
                  Your resume uploads and career analyses will appear here.
                </p>
              </div>
            )}
          </section>

          {/* Footer */}
          <footer
            className={`mt-16 flex flex-col justify-between gap-3 border-t pt-6 text-[10px] sm:flex-row ${borderColor} ${mutedText}`}
          >
            <p>CareerGraph AI — Intelligent Career Navigator</p>
            <p>Designed for clarity. Built for growth.</p>
          </footer>
        </div>
      </section>
    </main>
  );
}
