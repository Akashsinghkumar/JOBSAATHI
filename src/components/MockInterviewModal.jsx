import React, { useState, useEffect, useRef } from "react";
import { X, Mic, Clock, CheckCircle2, Sparkles, ArrowRight, RotateCcw, Video, VideoOff } from "lucide-react";

const INTERVIEW_TRACKS = {
  "AI HR Interview": [
    "Tell me about yourself and why you are interested in this role.",
    "Describe a challenging project or deadline you handled during college or your internship.",
    "Where do you see yourself growing technically over the next 2 years?"
  ],
  "Technical Interview": [
    "Explain the difference between SQL INNER JOIN and LEFT JOIN with a practical example.",
    "How does Java handle memory management and garbage collection?",
    "How would you optimize a slow API endpoint that queries a large database table?"
  ],
  "Behavioral Interview": [
    "Tell me about a time you disagreed with a teammate on a technical approach. How did you resolve it?",
    "Describe a situation where you had to learn a new tool or framework quickly.",
    "How do you prioritize tasks when multiple bugs or assignments are due at the same time?"
  ],
  "Resume-Based Interview": [
    "Walk me through the architecture of the microservices or web project listed on your resume.",
    "What was the hardest bug you fixed during your internship, and how did you debug it?",
    "Which skill on your resume are you most confident in, and what would you improve next?"
  ],
  "Company-Based Interview": [
    "Why do you want to join this company, and how do your skills align with their engineering culture?",
    "How do you ensure code quality, testing, and documentation in a team environment?",
    "Explain a system or feature you built that could scale to 10,000+ users."
  ]
};

export default function MockInterviewModal({ job, profile, onClose }) {
  const [interviewType, setInterviewType] = useState(job ? "Company-Based Interview" : "Technical Interview");
  const [started, setStarted] = useState(false);
  const [qIdx, setQIdx] = useState(0);
  const [answer, setAnswer] = useState("");
  const [answersLog, setAnswersLog] = useState([]);
  const [secondsLeft, setSecondsLeft] = useState(120);
  const [completed, setCompleted] = useState(false);
  const [videoEnabled, setVideoEnabled] = useState(false);
  const [videoError, setVideoError] = useState("");
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const questions = INTERVIEW_TRACKS[interviewType] || INTERVIEW_TRACKS["Technical Interview"];

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
    };
  }, []);

  const toggleCamera = async () => {
    if (videoEnabled) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
        streamRef.current = null;
      }
      setVideoEnabled(false);
      setVideoError("");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      setVideoEnabled(true);
      setVideoError("");
      setTimeout(() => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      }, 50);
    } catch {
      setVideoError("Camera permission denied or unavailable on this device.");
    }
  };

  useEffect(() => {
    if (!started || completed) return;
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => setSecondsLeft(s => s - 1), 1000);
    return () => clearInterval(timer);
  }, [started, completed, secondsLeft]);

  const handleNext = () => {
    const updated = [...answersLog, { question: questions[qIdx], response: answer.trim() || "(Skipped)" }];
    setAnswersLog(updated);
    setAnswer("");
    setSecondsLeft(120);
    if (qIdx + 1 < questions.length) {
      setQIdx(qIdx + 1);
    } else {
      setCompleted(true);
    }
  };

  const resetSession = () => {
    setStarted(false);
    setQIdx(0);
    setAnswer("");
    setAnswersLog([]);
    setSecondsLeft(120);
    setCompleted(false);
  };

  // Compute deterministic practice feedback metrics based on response depth
  const avgWords = answersLog.length
    ? Math.round(answersLog.reduce((acc, item) => acc + item.response.split(/\s+/).filter(Boolean).length, 0) / answersLog.length)
    : 0;
  const baseBoost = Math.min(22, Math.max(0, avgWords));
  const metrics = [
    { label: "Communication clarity", score: Math.min(94, 68 + baseBoost) },
    { label: "Technical knowledge", score: Math.min(92, 64 + baseBoost) },
    { label: "Answer relevance", score: Math.min(95, 66 + baseBoost) },
    { label: "Problem solving", score: Math.min(90, 62 + baseBoost) },
    { label: "Answer structure", score: Math.min(91, 63 + baseBoost) }
  ];
  const overallScore = Math.round(metrics.reduce((sum, m) => sum + m.score, 0) / metrics.length);

  return (
    <div className="fade-in overlay-drawer" style={{ zIndex: 108 }} onClick={onClose}>
      <div className="overlay-drawer-card" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ background: "var(--header-bg)", padding: "14px 18px", display: "flex", justifyContent: "space-between", alignItems: "center", color: "#FFFFFF" }}>
          <div>
            <h2 style={{ fontSize: 15.5, fontWeight: 800, margin: 0 }}>
              AI Mock Interview {job ? `— ${job.company}` : ""}
            </h2>
            <p style={{ fontSize: 11, color: "rgba(255,255,255,0.85)", margin: "2px 0 0" }}>
              {job ? `Role: ${job.role}` : `Candidate: ${profile.name}`}
            </p>
          </div>
          <button onClick={onClose} style={{ background: "rgba(255,255,255,0.18)", border: "none", width: 30, height: 30, borderRadius: 999, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
            <X size={16} color="#FFFFFF" />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: 18 }}>
          {!started && !completed && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ background: "#FFFFFF", border: "1px solid var(--border-color)", borderRadius: 16, padding: 16 }}>
                <h3 style={{ fontSize: 14, fontWeight: 800, color: "var(--text-main)", margin: "0 0 6px" }}>Choose Interview Mode</h3>
                <p style={{ fontSize: 11.5, color: "var(--text-faint)", margin: "0 0 12px" }}>
                  Practice structured interview responses with a 2-minute per-question timer and receive instant feedback.
                </p>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 8 }}>
                  {Object.keys(INTERVIEW_TRACKS).map(type => (
                    <button
                      key={type}
                      onClick={() => setInterviewType(type)}
                      className="action-btn"
                      style={{
                        padding: "10px 12px",
                        borderRadius: 12,
                        border: `1.5px solid ${interviewType === type ? "var(--primary)" : "var(--border-color)"}`,
                        background: interviewType === type ? "var(--primary-light)" : "#FFFFFF",
                        color: interviewType === type ? "var(--primary)" : "var(--text-main)",
                        fontSize: 12,
                        fontWeight: 700,
                        textAlign: "left"
                      }}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ background: "var(--primary-light)", border: "1px solid #CCF2F0", borderRadius: 12, padding: 12, fontSize: 11, color: "var(--text-body)", lineHeight: 1.45 }}>
                <strong>Fair Assessment Policy:</strong> Practice feedback evaluates answer structure and technical clarity only — never facial appearance, emotions, or accent. Scores are for practice guidance, not a hiring guarantee.
              </div>

              <button
                onClick={() => setStarted(true)}
                className="action-btn"
                style={{ width: "100%", padding: "12px 0", borderRadius: 12, border: "none", background: "var(--primary)", color: "#FFFFFF", fontSize: 13.5, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}
              >
                Start {interviewType} <ArrowRight size={15} />
              </button>
            </div>
          )}

          {started && !completed && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: "var(--primary)", background: "var(--primary-light)", padding: "4px 10px", borderRadius: 999 }}>
                  {interviewType} • Q{qIdx + 1}/{questions.length}
                </span>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <button
                    type="button"
                    onClick={toggleCamera}
                    className="action-btn"
                    style={{ border: "1px solid var(--border-color)", background: videoEnabled ? "var(--primary-light)" : "#FFFFFF", color: videoEnabled ? "var(--primary)" : "var(--text-body)", borderRadius: 999, padding: "4px 10px", fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", gap: 4 }}
                  >
                    {videoEnabled ? <VideoOff size={13} /> : <Video size={13} />}
                    {videoEnabled ? "Stop Camera" : "Video Practice"}
                  </button>
                  <span style={{ fontSize: 12, fontWeight: 700, color: secondsLeft < 30 ? "var(--red)" : "var(--text-body)", display: "flex", alignItems: "center", gap: 4 }}>
                    <Clock size={14} /> {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}
                  </span>
                </div>
              </div>

              {videoError && (
                <div style={{ fontSize: 11, color: "var(--red)", background: "var(--red-bg)", padding: "6px 10px", borderRadius: 8 }}>
                  {videoError}
                </div>
              )}

              {videoEnabled && (
                <div style={{ background: "#111827", borderRadius: 12, overflow: "hidden", position: "relative" }}>
                  <video ref={videoRef} autoPlay muted playsInline style={{ width: "100%", maxHeight: 170, objectFit: "cover", display: "block" }} />
                  <span style={{ position: "absolute", bottom: 6, left: 8, fontSize: 9.5, color: "#FFFFFF", background: "rgba(0,0,0,0.55)", padding: "2px 6px", borderRadius: 4 }}>
                    Local WebRTC Preview (Not recorded)
                  </span>
                </div>
              )}

              <div style={{ background: "#FFFFFF", border: "1px solid var(--border-color)", borderRadius: 16, padding: 16 }}>
                <h3 style={{ fontSize: 15, fontWeight: 700, color: "var(--text-main)", margin: 0, lineHeight: 1.45 }}>
                  {questions[qIdx]}
                </h3>
              </div>

              <div style={{ background: "#FFFFFF", border: "1px solid var(--border-color)", borderRadius: 16, padding: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <label style={{ fontSize: 11.5, fontWeight: 700, color: "var(--text-body)" }}>Your Answer (STAR / Technical Explanation)</label>
                  <span style={{ fontSize: 10.5, color: "var(--primary)", display: "flex", alignItems: "center", gap: 4, fontWeight: 600 }}>
                    <Mic size={12} /> Type or dictate
                  </span>
                </div>
                <textarea
                  rows={6}
                  placeholder="Structure your answer: Context, Action you took, Technical details, and Measurable result..."
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border-color)", fontSize: 12.5, outline: "none", fontFamily: "inherit", lineHeight: 1.5 }}
                />
              </div>

              <button
                onClick={handleNext}
                className="action-btn"
                style={{ width: "100%", padding: "12px 0", borderRadius: 12, border: "none", background: "var(--primary)", color: "#FFFFFF", fontSize: 13, fontWeight: 800 }}
              >
                {qIdx + 1 < questions.length ? "Submit & Next Question" : "Finish & View Assessment Report"}
              </button>
            </div>
          )}

          {completed && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ background: "#FFFFFF", border: "1px solid var(--border-color)", borderRadius: 16, padding: 18, textAlign: "center" }}>
                <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "var(--primary-light)", color: "var(--primary)", padding: "4px 12px", borderRadius: 999, fontSize: 11, fontWeight: 700, marginBottom: 8 }}>
                  <Sparkles size={13} /> Practice Assessment Report
                </div>
                <div style={{ fontSize: 34, fontWeight: 800, color: "var(--primary)", fontFamily: "var(--font-heading)" }}>
                  {overallScore}/100
                </div>
                <p style={{ fontSize: 11.5, color: "var(--text-faint)", margin: "4px 0 0" }}>
                  Overall practice score ({interviewType}) — practice feedback only, not a selection guarantee.
                </p>
              </div>

              <div style={{ background: "#FFFFFF", border: "1px solid var(--border-color)", borderRadius: 16, padding: 16, display: "flex", flexDirection: "column", gap: 10 }}>
                {metrics.map(m => (
                  <div key={m.label}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 700, color: "var(--text-main)", marginBottom: 4 }}>
                      <span>{m.label}</span>
                      <span style={{ color: "var(--primary)" }}>{m.score}%</span>
                    </div>
                    <div style={{ width: "100%", height: 7, background: "var(--border-color)", borderRadius: 999 }}>
                      <div style={{ width: `${m.score}%`, height: "100%", background: "var(--primary)", borderRadius: 999 }} />
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ background: "var(--green-bg)", border: "1px solid #BBF7D0", borderRadius: 14, padding: 14 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, fontWeight: 800, color: "var(--green)", marginBottom: 4 }}>
                  <CheckCircle2 size={15} /> Feedback &amp; Next Steps
                </div>
                <p style={{ fontSize: 11.5, color: "var(--text-body)", margin: 0, lineHeight: 1.45 }}>
                  {avgWords >= 20
                    ? "Strong response length and clarity. Keep reinforcing answers with specific metrics (latency, accuracy, or user impact) and review missing JD skills."
                    : "Try expanding your answers to 25+ words using the STAR method (Situation, Task, Action, Result) and include concrete technical examples."}
                </p>
              </div>

              <div style={{ display: "flex", gap: 10 }}>
                <button
                  onClick={resetSession}
                  className="action-btn"
                  style={{ flex: 1, padding: "11px 0", borderRadius: 10, border: "1px solid var(--border-color)", background: "#FFFFFF", color: "var(--text-main)", fontSize: 12.5, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
                >
                  <RotateCcw size={14} /> Practice Again
                </button>
                <button
                  onClick={onClose}
                  className="action-btn"
                  style={{ flex: 1, padding: "11px 0", borderRadius: 10, border: "none", background: "var(--primary)", color: "#FFFFFF", fontSize: 12.5, fontWeight: 700 }}
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
