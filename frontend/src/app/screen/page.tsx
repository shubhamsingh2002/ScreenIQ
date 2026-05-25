"use client";

import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function ScreenCandidate() {
  const [candidateName, setCandidateName] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [resumeText, setResumeText] = useState("");
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [streamingOutput, setStreamingOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  
  const { token, isInitialized } = useAuth();
  const router = useRouter();

  if (!isInitialized) return null; // Wait for session load
  if (!token) {
    if (typeof window !== "undefined") {
      router.push("/login");
    }
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setStreamingOutput("");

    try {
      let bodyData;
      let headers: HeadersInit = {
        Authorization: `Bearer ${token}`,
      };

      if (resumeFile) {
        const formData = new FormData();
        formData.append("candidate_name", candidateName);
        formData.append("job_description", jobDescription);
        formData.append("resume_file", resumeFile);
        if (resumeText) formData.append("resume", resumeText);
        bodyData = formData;
        // Do NOT set Content-Type for FormData, the browser will set it with the boundary automatically
      } else {
        headers["Content-Type"] = "application/json";
        bodyData = JSON.stringify({
          candidate_name: candidateName,
          job_description: jobDescription,
          resume: resumeText,
        });
      }

      const response = await fetch(`http://${window.location.hostname}:8000/api/applications/screen/`, {
        method: "POST",
        headers: headers,
        body: bodyData,
      });

      if (!response.ok) {
        throw new Error("Failed to start screening");
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder("utf-8");

      if (!reader) throw new Error("No reader available");

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        // The server sends `data: {...}\n\n`
        const lines = chunk.split("\n\n");
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const dataStr = line.replace("data: ", "").trim();
            if (dataStr === "[DONE]") {
              break;
            }
            try {
              const dataObj = JSON.parse(dataStr);
              if (dataObj.error) {
                setError(dataObj.error);
                break;
              }
              if (dataObj.content) {
                setStreamingOutput((prev) => prev + dataObj.content);
              }
            } catch (e) {
              // Ignore incomplete JSON chunks (sometimes SSE chunks cut JSON in half if not buffered properly on backend, but our backend sends 1 complete JSON per chunk)
            }
          }
        }
      }
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-in fade-in duration-500">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800">New Screening</h1>
          <p className="text-slate-500 mt-1">Run an AI evaluation for a new candidate</p>
        </div>
        <Link href="/dashboard" className="text-slate-600 hover:text-blue-600 font-semibold transition-colors flex items-center">
          &larr; Back to Dashboard
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Form Section */}
        <div className="glass-panel p-8 rounded-2xl shadow-sm border border-slate-200/60 relative">
          
          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded-r-lg mb-6 text-sm flex items-start">
              <svg className="w-5 h-5 mr-3 mt-0.5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd"></path></svg>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Candidate Name
              </label>
              <input
                type="text"
                required
                className="w-full bg-white/60 border border-slate-200/80 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all shadow-sm"
                value={candidateName}
                onChange={(e) => setCandidateName(e.target.value)}
                placeholder="e.g. Jane Doe"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Job Description
              </label>
              <textarea
                required
                rows={4}
                className="w-full bg-white/60 border border-slate-200/80 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all shadow-sm resize-none"
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the job requirements here..."
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Candidate Resume (PDF)
              </label>
              <div className="flex items-center justify-center w-full">
                <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-slate-300 border-dashed rounded-xl cursor-pointer bg-slate-50 hover:bg-slate-100 transition-colors">
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <svg className="w-8 h-8 mb-3 text-slate-400" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 20 16">
                        <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 13h3a3 3 0 0 0 0-6h-.025A5.56 5.56 0 0 0 16 6.5 5.5 5.5 0 0 0 5.207 5.021C5.137 5.017 5.071 5 5 5a4 4 0 0 0 0 8h2.167M10 15V6m0 0L8 8m2-2 2 2"/>
                    </svg>
                    <p className="mb-2 text-sm text-slate-500"><span className="font-semibold">Click to upload PDF</span> or drag and drop</p>
                    <p className="text-xs text-slate-500">{resumeFile ? resumeFile.name : "No file selected"}</p>
                  </div>
                  <input type="file" className="hidden" accept="application/pdf" onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      setResumeFile(e.target.files[0]);
                    }
                  }} />
                </label>
              </div>
              
              <div className="flex items-center my-4">
                <div className="flex-grow border-t border-slate-200"></div>
                <span className="flex-shrink-0 mx-4 text-slate-400 text-xs font-semibold uppercase">Or paste text</span>
                <div className="flex-grow border-t border-slate-200"></div>
              </div>

              <textarea
                rows={4}
                className="w-full bg-white/60 border border-slate-200/80 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all shadow-sm resize-none"
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste the candidate's full resume here if you didn't upload a PDF..."
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold rounded-xl py-4 hover:shadow-lg hover:-translate-y-0.5 focus:ring-4 focus:ring-blue-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none shadow-md flex justify-center items-center"
            >
              {loading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                  Processing Analysis...
                </>
              ) : "Run AI Screening"}
            </button>
          </form>
        </div>

        {/* Results HUD Section */}
        <div className="flex flex-col">
          <div className="bg-slate-900 rounded-t-2xl px-6 py-4 flex items-center justify-between border-b border-slate-700">
            <h2 className="text-white font-bold tracking-wide flex items-center">
              <span className="w-2 h-2 rounded-full bg-green-400 mr-3 animate-pulse"></span>
              AI Evaluation Output
            </h2>
            <div className="flex space-x-2">
              <div className="w-3 h-3 rounded-full bg-slate-700"></div>
              <div className="w-3 h-3 rounded-full bg-slate-700"></div>
              <div className="w-3 h-3 rounded-full bg-slate-700"></div>
            </div>
          </div>
          <div className="bg-[#0f172a] p-6 rounded-b-2xl flex-1 border border-t-0 border-slate-800 shadow-xl relative overflow-hidden group">
            {/* Glowing background effect for the terminal */}
            <div className={`absolute inset-0 bg-blue-500/5 pointer-events-none transition-opacity duration-1000 ${loading ? 'opacity-100' : 'opacity-0'}`}></div>
            
            <div className="h-full min-h-[400px] max-h-[600px] overflow-y-auto hud-scrollbar font-mono text-sm leading-relaxed text-blue-100/90 whitespace-pre-wrap">
              {!streamingOutput && !loading ? (
                <div className="flex flex-col items-center justify-center h-full text-slate-500 space-y-4">
                  <svg className="w-16 h-16 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path></svg>
                  <p>Awaiting submission...</p>
                </div>
              ) : (
                <>
                  {streamingOutput}
                  {loading && <span className="inline-block w-2 h-4 bg-blue-400 ml-1 animate-pulse align-middle"></span>}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
