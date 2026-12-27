
"use client";

import { useEffect, useState } from "react";
import Sidebar from "@/components/Sidebar";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

interface RoadmapTask {
  focus?: string;
  title?: string;
  task?: string;
  description?: string;
  duration?: string;
  resources?: string[];
  skills?: string[];
}

interface RoadmapData {
  target_role?: string;
  message?: string;
  days_30?: RoadmapTask[];
  days_60?: RoadmapTask[];
  days_90?: RoadmapTask[];
  roadmap?: {
    days_30?: RoadmapTask[];
    days_60?: RoadmapTask[];
    days_90?: RoadmapTask[];
  };
  required_skills?: string[];
}

interface CareerHistoryResponse {
  recommendations?: Array<{
    role?: string;
    target_role?: string;
  }>;
  roadmaps?: RoadmapData[];
}

function normalizeTasks(value: unknown): RoadmapTask[] {
  if (!Array.isArray(value)) return [];

  return value.map((item) => {
    if (typeof item === "string") {
      return { task: item };
    }

    if (item && typeof item === "object") {
      return item as RoadmapTask;
    }

    return { task: String(item) };
  });
}

export default function LearningRoadmap() {
  const [darkMode, setDarkMode] = useState(false);
  const [themeLoaded, setThemeLoaded] = useState(false);
  const [resumeId, setResumeId] = useState("");
  const [selectedRole, setSelectedRole] = useState("");
  const [roadmap, setRoadmap] = useState<RoadmapData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activePhase, setActivePhase] = useState("30");

  useEffect(() => {
    const savedTheme = localStorage.getItem("careergraph-theme");

    setDarkMode(savedTheme === "dark");
    setThemeLoaded(true);

    const params = new URLSearchParams(window.location.search);
    const id = params.get("resume_id");
    const role = params.get("role");

    if (id) setResumeId(id);
    if (role) setSelectedRole(role);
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

  async function loadRoadmap() {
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
    setRoadmap(null);

    try {
      const response = await fetch(
        `${API_URL}/api/v1/career/history/${resumeId.trim()}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to retrieve your learning roadmap."
        );
      }

      const history = data as CareerHistoryResponse;

      if (!Array.isArray(history.roadmaps) || history.roadmaps.length === 0) {
        throw new Error(
          "No saved roadmap was found. Please generate career recommendations first."
        );
      }

      const matchingRoadmap = selectedRole
        ? history.roadmaps.find(
            (item) =>
              item.target_role?.toLowerCase() === selectedRole.toLowerCase()
          )
        : undefined;

      const selectedRoadmap = matchingRoadmap ?? history.roadmaps[0];
      const stages = selectedRoadmap.roadmap ?? selectedRoadmap;

      const normalizedRoadmap: RoadmapData = {
        ...selectedRoadmap,
        days_30: normalizeTasks(stages.days_30),
        days_60: normalizeTasks(stages.days_60),
        days_90: normalizeTasks(stages.days_90),
      };

      setRoadmap(normalizedRoadmap);

      if (normalizedRoadmap.target_role) {
        setSelectedRole(normalizedRoadmap.target_role);
      }

      setActivePhase("30");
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

  const phases = [
    {
      id: "30",
      title: "Foundation",
      subtitle: "Build the fundamentals",
      days: "Days 01–30",
      tasks: roadmap?.days_30 ?? [],
    },
    {
      id: "60",
      title: "Skill Development",
      subtitle: "Build practical experience",
      days: "Days 31–60",
      tasks: roadmap?.days_60 ?? [],
    },
    {
      id: "90",
      title: "Career Readiness",
      subtitle: "Apply your knowledge",
      days: "Days 61–90",
      tasks: roadmap?.days_90 ?? [],
    },
  ];

  const currentPhase =
    phases.find((phase) => phase.id === activePhase) ?? phases[0];

  function getTaskTitle(task: RoadmapTask) {
    return (
      task.focus ||
      task.title ||
      task.task ||
      task.description ||
      "Learning task"
    );
  }

  function getTaskDescription(task: RoadmapTask) {
    return task.description || (task.focus && task.task ? task.task : "");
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
              Workspace / Learning Roadmap
            </p>
            <h2 className="mt-1 text-sm font-semibold">
              Your Learning Journey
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
              Personalized learning plan
            </p>

            <h1 className="mt-4 text-4xl font-semibold tracking-[-1.5px] md:text-5xl">
              Learn. Build.
              <br />
              <span className={muted}>Become career-ready.</span>
            </h1>

            <p className={`mt-5 max-w-xl text-sm leading-7 ${secondary}`}>
              Follow a structured 90-day learning plan based on your resume,
              career interests and identified skill gaps.
            </p>
          </section>

          <section className={`border p-6 md:p-8 ${border} ${panel}`}>
            <h2 className="text-base font-semibold">
              Load your saved learning roadmap
            </h2>

            <p className={`mt-2 text-xs leading-6 ${secondary}`}>
              Enter your Resume ID to retrieve the roadmap generated by your
              CareerGraph AI analysis.
            </p>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <div>
                <label className={`mb-2 block text-xs ${secondary}`}>
                  Resume ID
                </label>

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
              </div>

              <div>
                <label className={`mb-2 block text-xs ${secondary}`}>
                  Target career role
                </label>

                <input
                  type="text"
                  value={selectedRole}
                  onChange={(event) => setSelectedRole(event.target.value)}
                  placeholder="Example: Python Developer"
                  className={`w-full border px-4 py-4 text-sm outline-none focus:border-neutral-500 ${
                    darkMode
                      ? "border-[#303030] bg-[#111111] text-white placeholder:text-neutral-600"
                      : "border-neutral-200 bg-white text-black placeholder:text-neutral-400"
                  }`}
                />
              </div>
            </div>

            <button
              onClick={loadRoadmap}
              disabled={loading}
              className={`mt-5 w-full px-6 py-4 text-xs font-semibold transition disabled:opacity-50 md:w-auto ${
                darkMode
                  ? "bg-white text-black hover:bg-neutral-300"
                  : "bg-black text-white hover:bg-neutral-700"
              }`}
            >
              {loading ? "Loading roadmap..." : "Load my roadmap →"}
            </button>

            {error && (
              <div className="mt-5 border border-red-400 p-4 text-sm text-red-500">
                {error}
              </div>
            )}
          </section>

          {roadmap && (
            <section className="mt-12">
              <div className="mb-8">
                <p
                  className={`text-[10px] uppercase tracking-[2px] ${muted}`}
                >
                  Your personalized roadmap
                </p>

                <h2 className="mt-2 text-2xl font-semibold">
                  {roadmap.target_role ||
                    selectedRole ||
                    "Your Career Path"}
                </h2>

                <p className={`mt-2 text-sm ${secondary}`}>
                  {roadmap.message ||
                    "Your 90-day learning journey is ready."}
                </p>
              </div>

              <div className="mb-8 grid gap-4 md:grid-cols-3">
                {phases.map((phase, index) => (
                  <button
                    key={phase.id}
                    onClick={() => setActivePhase(phase.id)}
                    className={`border p-5 text-left transition ${
                      activePhase === phase.id
                        ? darkMode
                          ? "border-white bg-[#252525]"
                          : "border-black bg-neutral-100"
                        : border
                    }`}
                  >
                    <p
                      className={`text-[10px] uppercase tracking-[2px] ${muted}`}
                    >
                      Phase 0{index + 1}
                    </p>

                    <h3 className="mt-3 text-base font-semibold">
                      {phase.title}
                    </h3>

                    <p className={`mt-2 text-xs ${secondary}`}>
                      {phase.days}
                    </p>

                    <p className={`mt-4 text-xs ${muted}`}>
                      {phase.tasks.length} learning tasks
                    </p>
                  </button>
                ))}
              </div>

              <div className={`border p-6 md:p-8 ${border} ${panel}`}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p
                      className={`text-[10px] uppercase tracking-[2px] ${muted}`}
                    >
                      {currentPhase.days}
                    </p>

                    <h3 className="mt-2 text-xl font-semibold">
                      {currentPhase.title}
                    </h3>

                    <p className={`mt-2 text-xs ${secondary}`}>
                      {currentPhase.subtitle}
                    </p>
                  </div>

                  <span
                    className={`border px-3 py-2 text-[10px] font-semibold ${border}`}
                  >
                    {currentPhase.tasks.length} TASKS
                  </span>
                </div>

                <div className="mt-7 space-y-4">
                  {currentPhase.tasks.length > 0 ? (
                    currentPhase.tasks.map((task, index) => (
                      <div
                        key={`${activePhase}-${index}`}
                        className={`border p-5 ${border}`}
                      >
                        <div className="flex gap-4">
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center border text-xs font-semibold ${border}`}
                          >
                            {String(index + 1).padStart(2, "0")}
                          </div>

                          <div className="min-w-0 flex-1">
                            <h4 className="text-sm font-semibold">
                              {getTaskTitle(task)}
                            </h4>

                            {getTaskDescription(task) && (
                              <p
                                className={`mt-2 text-xs leading-6 ${secondary}`}
                              >
                                {getTaskDescription(task)}
                              </p>
                            )}

                            {task.duration && (
                              <p className={`mt-3 text-[11px] ${muted}`}>
                                Duration: {task.duration}
                              </p>
                            )}

                            {task.skills && task.skills.length > 0 && (
                              <div className="mt-3 flex flex-wrap gap-2">
                                {task.skills.map((skill) => (
                                  <span
                                    key={skill}
                                    className={`border px-2 py-1 text-[10px] ${border}`}
                                  >
                                    {skill}
                                  </span>
                                ))}
                              </div>
                            )}

                            {task.resources && task.resources.length > 0 && (
                              <div className="mt-3">
                                <p
                                  className={`text-[10px] font-semibold ${secondary}`}
                                >
                                  Learning resources
                                </p>

                                <ul
                                  className={`mt-2 list-inside list-disc text-xs ${secondary}`}
                                >
                                  {task.resources.map(
                                    (resource, resourceIndex) => (
                                      <li key={resourceIndex}>{resource}</li>
                                    )
                                  )}
                                </ul>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p
                      className={`py-8 text-center text-sm ${secondary}`}
                    >
                      No tasks are available for this phase in the saved
                      roadmap.
                    </p>
                  )}
                </div>
              </div>

              {roadmap.required_skills &&
                roadmap.required_skills.length > 0 && (
                  <div className={`mt-8 border p-6 ${border} ${panel}`}>
                    <h3 className="text-sm font-semibold">
                      Skills to develop
                    </h3>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {roadmap.required_skills.map((skill) => (
                        <span
                          key={skill}
                          className={`border px-4 py-2 text-xs ${border}`}
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
            </section>
          )}

          {!roadmap && !loading && (
            <section className={`mt-10 border p-8 text-center ${border}`}>
              <div className="text-3xl">▦</div>

              <h3 className="mt-4 text-base font-semibold">
                Your 90-day journey starts here
              </h3>

              <p
                className={`mx-auto mt-2 max-w-md text-xs leading-6 ${secondary}`}
              >
                Load your saved roadmap to see your learning phases, practical
                tasks and skills to develop.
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
