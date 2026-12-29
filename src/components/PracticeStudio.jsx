import React, { useState, useEffect, useRef } from "react";
import { PRACTICE_STUDIO_DATA, evaluateCalculatorExpression } from "../data/practiceStudioData";
import "./PracticeStudio.css";

const STORAGE_KEY = "jobsaathi-practice-v1";

function createFreshState() {
  return {
    index: 0,
    answers: {},
    flags: {},
    notes: {},
    highlights: {},
    deadline: Date.now() + PRACTICE_STUDIO_DATA.durationMinutes * 60000,
    submitted: false,
    finishedAt: null
  };
}

export default function PracticeStudio({ profile, onExit }) {
  const userName = profile?.name?.trim() || "Guest User";
  const userAvatar = profile?.avatar || profile?.photoUrl || "";

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);
  const [state, setState] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved && saved.deadline && saved.answers) {
        return { ...createFreshState(), ...saved };
      }
    } catch {
      // ignore
    }
    return createFreshState();
  });

  const [timerHidden, setTimerHidden] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(() =>
    Math.max(0, Math.ceil((state.deadline - Date.now()) / 1000))
  );
  const [highlightMode, setHighlightMode] = useState(false);
  const [modalType, setModalType] = useState(""); // "", "submit", "calculator", "materials", "notes", "camera", "help"
  const [noteDraft, setNoteDraft] = useState("");
  const [calcExpr, setCalcExpr] = useState("");
  const [reviewFilter, setReviewFilter] = useState("all");
  const [camStatus, setCamStatus] = useState("Camera is off.");
  const [camActive, setCamActive] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const Q = PRACTICE_STUDIO_DATA.questions;
  const sections = PRACTICE_STUDIO_DATA.sections;
  const currentQ = Q[state.index];
  const currentSec = sections[currentQ.section];

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  useEffect(() => {
    if (state.submitted) return;
    const interval = setInterval(() => {
      const left = Math.max(0, Math.ceil((state.deadline - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left <= 0) {
        setState(prev => ({ ...prev, submitted: true, finishedAt: Date.now() }));
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [state.deadline, state.submitted]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
    };
  }, []);

  const closeModal = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setCamActive(false);
    setCamStatus("Camera is off.");
    setModalType("");
  };

  const handlePassageHighlight = () => {
    if (!highlightMode) return;
    const sel = window.getSelection();
    const txt = sel ? sel.toString().trim() : "";
    if (txt && txt.length <= 500 && currentSec.passage.includes(txt)) {
      setState(prev => ({
        ...prev,
        highlights: { ...prev.highlights, [currentQ.section]: txt }
      }));
      if (sel) sel.removeAllRanges();
    }
  };

  const renderPassageWithHighlight = () => {
    const snippet = state.highlights[currentQ.section];
    if (!snippet) return currentSec.passage;
    const idx = currentSec.passage.indexOf(snippet);
    if (idx === -1) return currentSec.passage;
    return (
      <>
        {currentSec.passage.slice(0, idx)}
        <mark>{snippet}</mark>
        {currentSec.passage.slice(idx + snippet.length)}
      </>
    );
  };

  const answeredCount = Object.keys(state.answers).length;
  const flaggedCount = Object.values(state.flags).filter(Boolean).length;
  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  const correctCount = Q.filter(q => state.answers[q.id] === q.answer).length;
  const accuracy = answeredCount ? Math.round((correctCount / answeredCount) * 100) : 0;

  return (
    <div className="ps-root">
      <header className="ps-top">
        <div className="ps-brand">
          {userAvatar ? (
            <img src={userAvatar} alt={userName} className="ps-user-avatar-img" />
          ) : (
            <div className="ps-user-avatar" aria-hidden="true">
              {userName.charAt(0).toUpperCase()}
            </div>
          )}
          <div style={{ minWidth: 0 }}>
            <strong>{userName}</strong>
            <small>Practice Studio</small>
          </div>
        </div>

        <div className="ps-exam-title">
          Placement Readiness <small>Practice Set 01 · General assessment</small>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {!state.submitted && (
            <div className={`ps-timer ${secondsLeft < 300 ? "low" : ""}`}>
              <small>TIME LEFT</small>
              <span>
                {timerHidden
                  ? "Hidden"
                  : `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`}
              </span>
              <button
                type="button"
                onClick={() => setTimerHidden(!timerHidden)}
                title="Hide or show timer"
                aria-label="Hide or show timer"
              >
                ◉
              </button>
            </div>
          )}
          <button type="button" onClick={onExit} title="Back to JobSaathi">
            ← Back
          </button>
        </div>
      </header>

      <main className="ps-shell">
        {!state.submitted ? (
          <section>
            <div className="ps-crumb">Career Preparation / Mock Tests / Assessment</div>

            <div className="ps-overview">
              <div className="ps-sections">
                {sections.map((sec, idx) => (
                  <button
                    key={sec.name}
                    type="button"
                    className={`ps-section-btn ${currentQ.section === idx ? "current" : ""}`}
                    onClick={() => setState(prev => ({ ...prev, index: idx * 10 }))}
                  >
                    {sec.name}
                  </button>
                ))}
              </div>
              <div className="ps-progress-info">
                {answeredCount} / {Q.length} answered
              </div>
              <div className="ps-progress-track">
                <span style={{ width: `${(answeredCount / Q.length) * 100}%` }} />
              </div>

              <div className="ps-palette" aria-label="Question navigation">
                {Q.map((q, idx) => (
                  <button
                    key={q.id}
                    type="button"
                    className={`ps-qnum ${state.answers[q.id] !== undefined ? "answered" : ""} ${state.flags[q.id] ? "flagged" : ""} ${idx === state.index ? "active" : ""}`}
                    onClick={() => setState(prev => ({ ...prev, index: idx }))}
                  >
                    {q.id}
                  </button>
                ))}
              </div>

              <div className="ps-legend">
                <span><i className="ps-dot active" />Current</span>
                <span><i className="ps-dot done" />Answered</span>
                <span><i className="ps-dot" />Not answered</span>
                <span><i className="ps-dot flag" />Marked for review</span>
              </div>
            </div>

            <details className="ps-instructions" open>
              <summary>
                {currentSec.name} · Questions {currentQ.section * 10 + 1}–{currentQ.section * 10 + 10}
              </summary>
              <p>{currentSec.instructions}</p>
            </details>

            <div className="ps-workspace">
              <article className="ps-panel">
                <div className="ps-panel-head">
                  <h2>Reading &amp; reference</h2>
                  <span className="ps-tag">Section 0{currentQ.section + 1}</span>
                </div>
                <div
                  className="ps-passage"
                  onMouseUp={handlePassageHighlight}
                  onTouchEnd={handlePassageHighlight}
                >
                  <h3>{currentSec.subtitle}</h3>
                  {renderPassageWithHighlight()}
                </div>
              </article>

              <article className="ps-panel">
                <div className="ps-panel-head">
                  <h2>Question {currentQ.id} of {Q.length}</h2>
                  <button
                    type="button"
                    className="ps-link-button"
                    onClick={() =>
                      setState(prev => ({
                        ...prev,
                        flags: { ...prev.flags, [currentQ.id]: !prev.flags[currentQ.id] }
                      }))
                    }
                  >
                    {state.flags[currentQ.id] ? "★ Marked for review" : "☆ Mark for review"}
                  </button>
                </div>

                <div className="ps-question-body">
                  <div className="ps-question-meta">
                    <span className="ps-tag">Single select</span>
                    <span>+1 mark · No negative marking</span>
                  </div>
                  <h3>{currentQ.prompt}</h3>

                  <div role="group" aria-label="Answer options">
                    {currentQ.options.map((opt, idx) => {
                      const selected = state.answers[currentQ.id] === idx;
                      return (
                        <button
                          key={opt}
                          type="button"
                          className={`ps-option ${selected ? "selected" : ""}`}
                          onClick={() =>
                            setState(prev => ({
                              ...prev,
                              answers: { ...prev.answers, [currentQ.id]: idx }
                            }))
                          }
                        >
                          <span className="ps-letter">{String.fromCharCode(65 + idx)}</span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="ps-question-actions">
                    <button
                      type="button"
                      className="ps-link-button"
                      disabled={state.answers[currentQ.id] === undefined}
                      onClick={() =>
                        setState(prev => {
                          const nextAns = { ...prev.answers };
                          delete nextAns[currentQ.id];
                          return { ...prev, answers: nextAns };
                        })
                      }
                    >
                      Clear response
                    </button>
                    <span className="ps-muted">
                      {highlightMode
                        ? "Select reference text to highlight."
                        : "Progress saved on this device"}
                    </span>
                  </div>
                </div>
              </article>

              <aside className="ps-tools" aria-label="Assessment tools">
                <button type="button" className="ps-tool" onClick={() => setModalType("calculator")}>
                  <span>▦</span>Calculator
                </button>
                <button type="button" className="ps-tool" onClick={() => setModalType("materials")}>
                  <span>▤</span>Materials
                </button>
                <button
                  type="button"
                  className="ps-tool"
                  onClick={() => {
                    setNoteDraft(state.notes[currentQ.id] || "");
                    setModalType("notes");
                  }}
                >
                  <span>✎</span>Notes
                </button>
                <button
                  type="button"
                  className={`ps-tool ${highlightMode ? "on" : ""}`}
                  onClick={() => {
                    if (highlightMode) {
                      setState(prev => {
                        const nextH = { ...prev.highlights };
                        delete nextH[currentQ.section];
                        return { ...prev, highlights: nextH };
                      });
                    }
                    setHighlightMode(!highlightMode);
                  }}
                >
                  <span>✦</span>Highlighter
                </button>
                <button type="button" className="ps-tool" onClick={() => setModalType("camera")}>
                  <span>▣</span>Camera preview
                </button>
                <button type="button" className="ps-tool" onClick={() => setModalType("help")}>
                  <span>?</span>Help
                </button>
              </aside>
            </div>
          </section>
        ) : (
          <section className="ps-result">
            <span className="ps-tag">Assessment complete</span>
            <h1>Your practice report</h1>
            <p className="ps-muted">
              Original sample questions · Not an employer certification or hiring prediction.
            </p>

            <div className="ps-result-grid">
              <div className="ps-metric">
                <strong>{correctCount}/{Q.length}</strong>Score
              </div>
              <div className="ps-metric">
                <strong>{Math.round((correctCount / Q.length) * 100)}%</strong>Overall score
              </div>
              <div className="ps-metric">
                <strong>{answeredCount}/{Q.length}</strong>Attempted
              </div>
              <div className="ps-metric">
                <strong>{accuracy}%</strong>Accuracy
              </div>
            </div>

            <h2>Section performance</h2>
            {sections.map((sec, idx) => {
              const secScore = Q.filter(q => q.section === idx && state.answers[q.id] === q.answer).length;
              return (
                <div key={sec.name} style={{ marginBottom: 10 }}>
                  <p style={{ margin: "8px 0 4px" }}>
                    <strong>{sec.name}</strong> · {secScore}/10
                  </p>
                  <div className="ps-progress-track">
                    <span style={{ width: `${secScore * 10}%` }} />
                  </div>
                </div>
              );
            })}

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "18px 0" }}>
              <button
                type="button"
                className="ps-primary"
                onClick={() => {
                  if (window.confirm("Start a new attempt? This replaces local practice progress.")) {
                    const fresh = createFreshState();
                    setState(fresh);
                    setSecondsLeft(PRACTICE_STUDIO_DATA.durationMinutes * 60);
                  }
                }}
              >
                Start new attempt
              </button>
              <button
                type="button"
                onClick={() => {
                  const blob = new Blob(
                    [JSON.stringify({ test: PRACTICE_STUDIO_DATA.title, correct: correctCount, total: Q.length, attempted: answeredCount, answers: state.answers, finishedAt: state.finishedAt }, null, 2)],
                    { type: "application/json" }
                  );
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = "JobSaathi_Result.json";
                  a.click();
                  URL.revokeObjectURL(url);
                }}
              >
                Download result JSON
              </button>
              <button type="button" onClick={() => window.print()}>
                Print report
              </button>
            </div>

            <h2>Answer review</h2>
            <label>
              Filter:{" "}
              <select value={reviewFilter} onChange={(e) => setReviewFilter(e.target.value)}>
                <option value="all">All questions</option>
                <option value="incorrect">Incorrect</option>
                <option value="unanswered">Unanswered</option>
                <option value="correct">Correct</option>
              </select>
            </label>

            <div>
              {Q.filter(q => {
                const a = state.answers[q.id];
                if (reviewFilter === "incorrect") return a !== undefined && a !== q.answer;
                if (reviewFilter === "unanswered") return a === undefined;
                if (reviewFilter === "correct") return a === q.answer;
                return true;
              }).map(q => {
                const a = state.answers[q.id];
                const status = a === undefined ? "Unanswered" : a === q.answer ? "Correct" : "Incorrect";
                return (
                  <details key={q.id} className="ps-review-item">
                    <summary>
                      {q.id}. {q.prompt}{" "}
                      <span className={status === "Correct" ? "ps-good" : "ps-bad"}>· {status}</span>
                    </summary>
                    <p>Your answer: {a === undefined ? "Not answered" : q.options[a]}</p>
                    <p className="ps-good"><strong>Correct answer: {q.options[q.answer]}</strong></p>
                    <p>{q.explanation}</p>
                  </details>
                );
              })}
            </div>
          </section>
        )}
      </main>

      {!state.submitted && (
        <footer className="ps-footer">
          <button
            type="button"
            disabled={state.index === 0}
            onClick={() => setState(prev => ({ ...prev, index: prev.index - 1 }))}
          >
            ← Previous
          </button>
          <div className="ps-footer-mid">
            Progress saved on this device.<br />
            {flaggedCount} marked for review
          </div>
          <div className="ps-footer-right">
            <button type="button" onClick={() => setModalType("submit")}>
              Finish test
            </button>
            <button
              type="button"
              className="ps-primary"
              onClick={() =>
                state.index === Q.length - 1
                  ? setModalType("submit")
                  : setState(prev => ({ ...prev, index: prev.index + 1 }))
              }
            >
              {state.index === Q.length - 1 ? "Review & finish →" : "Next →"}
            </button>
          </div>
        </footer>
      )}

      {modalType && (
        <div className="ps-modal-backdrop" onClick={closeModal}>
          <div className="ps-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ps-modal-top">
              <h2>
                {modalType === "submit" && "Finish practice test?"}
                {modalType === "calculator" && "Calculator"}
                {modalType === "materials" && "Reference materials"}
                {modalType === "notes" && `Notes · Question ${currentQ.id}`}
                {modalType === "camera" && "Optional camera preview"}
                {modalType === "help" && "Practice help"}
              </h2>
              <button type="button" onClick={closeModal} aria-label="Close">✕</button>
            </div>

            {modalType === "submit" && (
              <div>
                <p>
                  You answered <strong>{answeredCount} of {Q.length}</strong> questions.{" "}
                  {Q.length - answeredCount} unanswered questions will receive zero marks.
                </p>
                <p>After submitting, you can review every answer and explanation.</p>
                <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
                  <button type="button" onClick={closeModal}>Continue test</button>
                  <button
                    type="button"
                    className="ps-primary"
                    onClick={() => {
                      setState(prev => ({ ...prev, submitted: true, finishedAt: Date.now() }));
                      closeModal();
                    }}
                  >
                    Submit &amp; view results
                  </button>
                </div>
              </div>
            )}

            {modalType === "calculator" && (
              <div>
                <div className="ps-calc">
                  <input
                    aria-label="Calculator expression"
                    value={calcExpr}
                    onChange={(e) => setCalcExpr(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        try { setCalcExpr(evaluateCalculatorExpression(calcExpr)); } catch { setCalcExpr("Error"); }
                      }
                    }}
                    placeholder="0"
                  />
                  {["7", "8", "9", "÷", "4", "5", "6", "×", "1", "2", "3", "−", "0", ".", "(", ")", "C", "DEL", "+", "="].map(k => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => {
                        if (k === "C") setCalcExpr("");
                        else if (k === "DEL") setCalcExpr(calcExpr.slice(0, -1));
                        else if (k === "=") {
                          try { setCalcExpr(evaluateCalculatorExpression(calcExpr)); } catch { setCalcExpr("Error"); }
                        } else {
                          setCalcExpr(calcExpr + k);
                        }
                      }}
                    >
                      {k}
                    </button>
                  ))}
                </div>
                <p className="ps-muted" style={{ marginTop: 10 }}>Basic arithmetic only.</p>
              </div>
            )}

            {modalType === "materials" && (
              <div>
                <p><strong>Quantitative:</strong> Percentage = part ÷ total × 100; average = sum ÷ count; speed = distance ÷ time; simple interest = principal × rate × time.</p>
                <p><strong>Reasoning:</strong> Check relationships and differences; avoid unsupported assumptions.</p>
                <p><strong>Verbal:</strong> Identify the main idea and support conclusions using the passage.</p>
                <p><strong>Technical:</strong> Read each scenario carefully. Use the section reference panel where relevant.</p>
              </div>
            )}

            {modalType === "notes" && (
              <div>
                <p className="ps-muted">Private practice notes stored on this device.</p>
                <textarea
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  maxLength={2000}
                  placeholder="Write your notes here..."
                  style={{ width: "100%", minHeight: 150, border: "1px solid var(--ps-border)", borderRadius: 10, padding: 12 }}
                />
                <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12 }}>
                  <button
                    type="button"
                    className="ps-primary"
                    onClick={() => {
                      setState(prev => ({
                        ...prev,
                        notes: { ...prev.notes, [currentQ.id]: noteDraft }
                      }));
                      closeModal();
                    }}
                  >
                    Save notes
                  </button>
                </div>
              </div>
            )}

            {modalType === "camera" && (
              <div>
                <p>This only previews your own camera locally. It does not record, upload or score you. Camera access is optional.</p>
                {camActive && (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    style={{ width: "100%", background: "#19352c", borderRadius: 12, minHeight: 140 }}
                  />
                )}
                <p className="ps-muted">{camStatus}</p>
                <button
                  type="button"
                  className="ps-primary"
                  disabled={camActive}
                  onClick={async () => {
                    try {
                      if (!navigator.mediaDevices?.getUserMedia) throw new Error("Camera requires HTTPS or localhost.");
                      const active = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
                      streamRef.current = active;
                      setCamActive(true);
                      setCamStatus("Local preview active. Close to turn off.");
                      setTimeout(() => {
                        if (videoRef.current) videoRef.current.srcObject = active;
                      }, 50);
                    } catch (err) {
                      setCamStatus(`Camera unavailable: ${err.message}`);
                    }
                  }}
                >
                  Enable camera
                </button>
              </div>
            )}

            {modalType === "help" && (
              <div>
                <p>Choose one option per question. Use the question palette or Previous/Next to navigate. Mark difficult questions and return later.</p>
                <p>The timer continues while this tab is closed. Answers and notes are saved locally. The highlighter marks selected text in the reference panel. Finish to see the score and solutions.</p>
                <p>Camera preview is optional, local only and does not record or upload.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
