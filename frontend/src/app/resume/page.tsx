
"use client";

import { useEffect, useRef, useState } from "react";
import Sidebar from "@/components/Sidebar";

interface ResumeResult {
  resume_id: number;
  filename: string;
  file_size: number;
  email: string | null;
  phone: string | null;
  skills: string[];
  total_characters?: number;
  character_count?: number;
  extracted_characters?: number;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function ResumeAnalyzer() {
  const [darkMode, setDarkMode] = useState(false);
  const [themeLoaded, setThemeLoaded] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ResumeResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem("careergraph-theme");
    setDarkMode(saved === "dark");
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

  const bg = darkMode
    ? "bg-[#111111] text-white"
    : "bg-white text-[#171717]";

  const panel = darkMode ? "bg-[#191919]" : "bg-white";
  const border = darkMode ? "border-[#303030]" : "border-neutral-200";
  const secondary = darkMode ? "text-neutral-400" : "text-neutral-500";
  const muted = darkMode ? "text-neutral-500" : "text-neutral-400";

  function selectFile(selected: File | undefined) {
    setError("");
    setResult(null);

    if (!selected) return;

    if (!selected.name.toLowerCase().endsWith(".pdf")) {
      setError("Please select a PDF file.");
      return;
    }

    if (selected.size > 5 * 1024 * 1024) {
      setError("Your PDF must be smaller than 5 MB.");
      return;
    }

    setFile(selected);
  }

  async function analyzeResume() {
    if (!file) {
      setError("Please select a resume first.");
      return;
    }

    if (!API_URL) {
      setError(
        "Backend URL is not configured. Set NEXT_PUBLIC_API_URL in your frontend environment file."
      );
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch(`${API_URL}/api/v1/resume/upload`, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to analyze your resume.");
      }

      const normalizedData: ResumeResult = {
        ...data,
        total_characters: Number(
          data.total_characters ??
            data.character_count ??
            data.extracted_characters ??
            0
        ),
        skills: Array.isArray(data.skills) ? data.skills : [],
      };

      setResult(normalizedData);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Something went wrong.";

      if (message.toLowerCase().includes("failed to fetch")) {
        setError(
          "Cannot connect to the backend. Check that FastAPI is running and CORS is configured."
        );
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  }

  function formatSize(bytes: number) {
    return `${(bytes / 1024).toFixed(1)} KB`;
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
              Workspace / Resume Analyzer
            </p>
            <h2 className="mt-1 text-sm font-semibold">Resume Analyzer</h2>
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
              AI-powered resume intelligence
            </p>

            <h1 className="mt-4 text-4xl font-semibold tracking-[-1.5px] md:text-5xl">
              Understand your
              <br />
              <span className={muted}>professional profile.</span>
            </h1>

            <p className={`mt-5 max-w-xl text-sm leading-7 ${secondary}`}>
              Upload your resume and let CareerGraph AI extract your
              professional information, identify technical skills and prepare
              your profile for career analysis.
            </p>
          </section>

          <section className={`border p-6 md:p-9 ${border} ${panel}`}>
            <div className="mb-7">
              <h2 className="text-base font-semibold">Upload your resume</h2>
              <p className={`mt-2 text-xs ${muted}`}>
                Supported format: PDF · Maximum file size: 5 MB
              </p>
            </div>

            <div
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                selectFile(event.dataTransfer.files[0]);
              }}
              onClick={() => inputRef.current?.click()}
              className={`flex min-h-[220px] cursor-pointer flex-col items-center justify-center border border-dashed p-7 text-center transition ${
                dragging
                  ? "border-black bg-neutral-100 dark:border-white"
                  : border
              } ${darkMode && dragging ? "bg-[#252525]" : ""}`}
            >
              <input
                ref={inputRef}
                type="file"
                accept=".pdf,application/pdf"
                className="hidden"
                onChange={(event) =>
                  selectFile(event.target.files?.[0])
                }
              />

              <div className="flex h-14 w-14 items-center justify-center border border-neutral-300 text-2xl">
                ↑
              </div>

              <h3 className="mt-5 text-sm font-semibold">
                {file ? file.name : "Drop your resume here"}
              </h3>

              <p className={`mt-2 text-xs ${muted}`}>
                {file
                  ? `${formatSize(file.size)} · PDF document`
                  : "or click to browse files from your computer"}
              </p>

              {!file && (
                <span className="mt-5 border border-current px-5 py-2 text-xs font-medium">
                  Browse files
                </span>
              )}
            </div>

            {file && (
              <div
                className={`mt-5 flex items-center justify-between border p-4 ${border}`}
              >
                <div>
                  <p className="text-xs font-semibold">{file.name}</p>
                  <p className={`mt-1 text-[11px] ${muted}`}>
                    {formatSize(file.size)}
                  </p>
                </div>

                <button
                  onClick={() => {
                    setFile(null);
                    setResult(null);
                    setError("");
                    if (inputRef.current) {
                      inputRef.current.value = "";
                    }
                  }}
                  className={`text-xs underline ${secondary}`}
                >
                  Remove
                </button>
              </div>
            )}

            {error && (
              <div className="mt-5 border border-red-400 p-4 text-sm text-red-500">
                {error}
              </div>
            )}

            <button
              onClick={analyzeResume}
              disabled={!file || loading}
              className={`mt-7 w-full py-4 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                darkMode
                  ? "bg-white text-black hover:bg-neutral-300"
                  : "bg-black text-white hover:bg-neutral-700"
              }`}
            >
              {loading ? "Analyzing your resume..." : "Analyze resume →"}
            </button>

            <p className={`mt-4 text-center text-[10px] ${muted}`}>
              Your resume is processed through your CareerGraph AI backend.
            </p>
          </section>

          {result && (
            <section className="mt-10 space-y-6">
              <div className={`border p-6 ${border} ${panel}`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p
                      className={`text-[10px] uppercase tracking-[2px] ${muted}`}
                    >
                      Analysis completed
                    </p>
                    <h2 className="mt-2 text-xl font-semibold">
                      Your resume profile
                    </h2>
                  </div>

                  <span className="border border-neutral-400 px-3 py-2 text-[10px] font-semibold">
                    SUCCESS
                  </span>
                </div>

                <div className="mt-7 grid grid-cols-1 gap-5 border-t pt-6 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <p className={`text-xs ${muted}`}>Resume ID</p>
                    <p className="mt-2 text-2xl font-semibold">
                      #{result.resume_id}
                    </p>
                  </div>

                  <div>
                    <p className={`text-xs ${muted}`}>
                      Extracted characters
                    </p>
                    <p className="mt-2 text-2xl font-semibold">
                      {Number(
                        result.total_characters ??
                          result.character_count ??
                          result.extracted_characters ??
                          0
                      ).toLocaleString()}
                    </p>
                  </div>

                  <div>
                    <p className={`text-xs ${muted}`}>Detected skills</p>
                    <p className="mt-2 text-2xl font-semibold">
                      {result.skills.length}
                    </p>
                  </div>
                </div>
              </div>

              <div className={`border p-6 ${border} ${panel}`}>
                <h3 className="text-sm font-semibold">Contact information</h3>

                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  <div>
                    <p className={`text-xs ${muted}`}>Email address</p>
                    <p className="mt-2 break-all text-sm font-medium">
                      {result.email || "Not detected"}
                    </p>
                  </div>

                  <div>
                    <p className={`text-xs ${muted}`}>Phone number</p>
                    <p className="mt-2 text-sm font-medium">
                      {result.phone || "Not detected"}
                    </p>
                  </div>
                </div>
              </div>

              <div className={`border p-6 ${border} ${panel}`}>
                <h3 className="text-sm font-semibold">
                  Detected technical skills
                </h3>

                <p className={`mt-2 text-xs ${muted}`}>
                  Skills identified from the uploaded resume.
                </p>

                {result.skills.length > 0 ? (
                  <div className="mt-5 flex flex-wrap gap-2">
                    {result.skills.map((skill) => (
                      <span
                        key={skill}
                        className={`border px-4 py-2 text-xs ${border}`}
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className={`mt-5 text-xs ${muted}`}>
                    No supported skills were detected.
                  </p>
                )}
              </div>

              <div className={`border p-6 ${border} ${panel}`}>
                <h3 className="text-sm font-semibold">Next step</h3>

                <p className={`mt-2 text-xs leading-6 ${secondary}`}>
                  Your resume has been saved. You can now use its Resume ID to
                  compare your profile with job descriptions.
                </p>

                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    onClick={() => {
                      window.location.href = `/matching?resume_id=${result.resume_id}`;
                    }}
                    className="bg-black px-5 py-3 text-xs font-semibold text-white transition hover:bg-neutral-700 dark:bg-white dark:text-black"
                  >
                    Continue to Job Matching →
                  </button>

                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(String(result.resume_id));
                    }}
                    className={`border px-5 py-3 text-xs font-semibold ${border}`}
                  >
                    Copy Resume ID
                  </button>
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