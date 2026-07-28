import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router";
import { getReportDetails, downloadResumePdf } from "../services/ai.api";
import "./ReportView.scss";

function ReportView({ reportId: propReportId, onBack: propOnBack }) {
  const { id } = useParams();
  const navigate = useNavigate();

  const reportId = propReportId || id;
  const onBack = propOnBack || (() => navigate("/"));
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeSection, setActiveSection] = useState("technical"); // 'technical' | 'behavioral' | 'roadmap'
  const [openQuestionIndex, setOpenQuestionIndex] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const [checkedTasks, setCheckedTasks] = useState(() => {
    try {
      const saved = localStorage.getItem(`checked_tasks_${reportId}`);
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const mainContentRef = useRef(null);

  // Load checked tasks from localStorage on reportId change
  useEffect(() => {
    if (!reportId) return;
    try {
      const saved = localStorage.getItem(`checked_tasks_${reportId}`);
      setCheckedTasks(saved ? JSON.parse(saved) : {});
    } catch (e) {
      setCheckedTasks({});
    }
  }, [reportId]);

  // Set scroll restoration to manual to prevent browser scroll injection
  useEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
    return () => {
      if ("scrollRestoration" in window.history) {
        window.history.scrollRestoration = "auto";
      }
    };
  }, []);

  useEffect(() => {
    async function loadDetails() {
      try {
        setLoading(true);
        const data = await getReportDetails(reportId);
        setReport(data);
        setSelectedDayIdx(0);
      } catch (err) {
        setError("Failed to load interview report details.");
      } finally {
        setLoading(false);
      }
    }
    loadDetails();
  }, [reportId]);

  // Scroll content pane and explorer container to top when active section or selected day changes
  useEffect(() => {
    const resetScroll = () => {
      if (mainContentRef.current) {
        mainContentRef.current.scrollTop = 0;
      }
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
      window.scrollTo(0, 0);
    };

    resetScroll(); // Reset immediately
    
    // Reset after browser layout painting and native scroll restoration
    const t1 = setTimeout(resetScroll, 20);
    const t2 = setTimeout(resetScroll, 100);
    const t3 = setTimeout(resetScroll, 500);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [activeSection, selectedDayIdx, report, loading]);

  const handleDownloadPdf = async () => {
    if (!report) return;
    try {
      setDownloading(true);
      await downloadResumePdf(report._id, report.title || "tailored_resume");
    } catch (err) {
      alert("Failed to download tailored resume PDF. Please check backend status.");
    } finally {
      setDownloading(false);
    }
  };

  const toggleTask = (dayIndex, taskIndex) => {
    const key = `${dayIndex}-${taskIndex}`;
    setCheckedTasks(prev => {
      const updated = {
        ...prev,
        [key]: !prev[key]
      };
      try {
        localStorage.setItem(`checked_tasks_${reportId}`, JSON.stringify(updated));
      } catch (e) {
        console.error("Failed to save checked tasks to localStorage:", e);
      }
      return updated;
    });
  };

  if (loading) {
    return (
      <div className="report-loading-container">
        <div className="report-spinner"></div>
        <p>Retrieving report analysis...</p>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="report-error-container">
        <h2>System Error</h2>
        <p>{error || "No report data found."}</p>
        <button className="button primary-button" onClick={onBack}>
          Back to Dashboard
        </button>
      </div>
    );
  }

  const currentQuestions = 
    activeSection === "technical" 
      ? report.technicalQuestions || [] 
      : report.behavioralQuestions || [];

  const sectionTitle = activeSection === "technical" ? "Technical Questions" : "Behavioral Questions";
  
  // Custom evaluator based on match score
  const getScoreInfo = (score) => {
    if (score >= 80) return { text: "Strong match for this role", color: "var(--color-success)" };
    if (score >= 65) return { text: "Good match for this role", color: "var(--color-accent-teal)" };
    return { text: "Requires focus & prep", color: "var(--color-warning)" };
  };

  const scoreInfo = getScoreInfo(report.matchScore);

  const getDayProgress = (dayIdx, tasks) => {
    if (!tasks || tasks.length === 0) return { completed: 0, total: 0, percentage: 0 };
    const completed = tasks.filter((_, taskIdx) => !!checkedTasks[`${dayIdx}-${taskIdx}`]).length;
    return {
      completed,
      total: tasks.length,
      percentage: Math.round((completed / tasks.length) * 100)
    };
  };

  const getOverallProgress = () => {
    if (!report || !report.preparationPlan) return { completed: 0, total: 0, percentage: 0 };
    let completed = 0;
    let total = 0;
    report.preparationPlan.forEach((plan, dayIdx) => {
      (plan.tasks || []).forEach((_, taskIdx) => {
        total++;
        if (!!checkedTasks[`${dayIdx}-${taskIdx}`]) {
          completed++;
        }
      });
    });
    return {
      completed,
      total,
      percentage: total > 0 ? Math.round((completed / total) * 100) : 0
    };
  };

  return (
    <div className="report-explorer">
      {/* 1. Left Sidebar */}
      <aside className="report-sidebar">
        <div className="sidebar-top">
          <button className="back-button" onClick={onBack}>
            <span className="arrow">←</span> Dashboard
          </button>
          
          <div className="sidebar-title-section">
            <span className="subtitle">SECTIONS</span>
          </div>

          <nav className="sidebar-nav">
            <button 
              className={`nav-item ${activeSection === "technical" ? "active" : ""}`}
              onClick={() => {
                setActiveSection("technical");
                setOpenQuestionIndex(null);
              }}
            >
              <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="4 17 10 11 4 5" />
                <line x1="12" y1="19" x2="20" y2="19" />
              </svg>
              <span className="nav-label">Technical Questions</span>
            </button>

            <button 
              className={`nav-item ${activeSection === "behavioral" ? "active" : ""}`}
              onClick={() => {
                setActiveSection("behavioral");
                setOpenQuestionIndex(null);
              }}
            >
              <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
              </svg>
              <span className="nav-label">Behavioral Questions</span>
            </button>

            <button 
              className={`nav-item ${activeSection === "roadmap" ? "active" : ""}`}
              onClick={() => {
                setActiveSection("roadmap");
                setOpenQuestionIndex(null);
              }}
            >
              <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
              </svg>
              <span className="nav-label">Road Map</span>
            </button>
          </nav>
        </div>

        {/* Tailored PDF Resume Download Button */}
        <div className="sidebar-bottom">
          <button 
            className="button primary-button download-resume-btn" 
            onClick={handleDownloadPdf}
            disabled={downloading}
          >
            {downloading ? (
              <>
                <span className="mini-spinner"></span>
                Generating PDF...
              </>
            ) : (
              <>
                <span>✨</span> Download Resume
              </>
            )}
          </button>
        </div>
      </aside>

      {/* 2. Middle Content Pane */}
      <main className="report-main-content" ref={mainContentRef} key={activeSection}>
        {activeSection !== "roadmap" ? (
          <div className="questions-section">
            <div className="content-header">
              <h2>{sectionTitle}</h2>
              <span className="badge">{currentQuestions.length} questions</span>
            </div>

            <div className="questions-list">
              {currentQuestions.map((q, idx) => {
                const isOpen = openQuestionIndex === idx;
                return (
                  <div 
                    key={idx} 
                    className={`question-accordion-card ${isOpen ? "open" : ""}`}
                  >
                    {/* Header */}
                    <div 
                      className="accordion-header" 
                      onClick={() => setOpenQuestionIndex(isOpen ? null : idx)}
                    >
                      <div className="header-left">
                        <span className="question-tag">Q{idx + 1}</span>
                        <p className="question-text">{q.question}</p>
                      </div>
                      <span className={`chevron ${isOpen ? "rotated" : ""}`}>▼</span>
                    </div>

                    {/* Expandable Panel */}
                    <div className="accordion-content">
                      <div className="content-inner">
                        <div className="info-block">
                          <h4 className="info-badge intention">INTENTION</h4>
                          <p>{q.intention}</p>
                        </div>
                        <div className="info-block">
                          <h4 className="info-badge model-answer">MODEL ANSWER</h4>
                          <p className="answer-text">{q.answer}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="roadmap-section">
            <div className="content-header">
              <h2>Road Map</h2>
              <span className="badge">{(report.preparationPlan || []).length} Days Plan</span>
            </div>

            {/* Overall Progress Tracker */}
            {(() => {
              const overall = getOverallProgress();
              return (
                <div className="roadmap-overall-progress">
                  <div className="progress-info">
                    <span className="progress-label">Overall Completion</span>
                    <span className="progress-value">{overall.completed} / {overall.total} Tasks ({overall.percentage}%)</span>
                  </div>
                  <div className="progress-bar-container">
                    <div 
                      className="progress-bar-fill" 
                      style={{ width: `${overall.percentage}%` }}
                    ></div>
                  </div>
                </div>
              );
            })()}

            {/* Compact Day Selection Pills */}
            <div className="roadmap-day-tabs">
              {(report.preparationPlan || []).map((plan, dayIdx) => {
                const dayProgress = getDayProgress(dayIdx, plan.tasks);
                const isActive = selectedDayIdx === dayIdx;
                const isFullyCompleted = dayProgress.total > 0 && dayProgress.completed === dayProgress.total;
                return (
                  <button
                    key={dayIdx}
                    className={`day-tab-pill ${isActive ? "active" : ""} ${isFullyCompleted ? "completed" : ""}`}
                    onClick={() => setSelectedDayIdx(dayIdx)}
                    title={`Day ${plan.day}: ${dayProgress.completed}/${dayProgress.total} completed`}
                  >
                    <span className="pill-day-label">Day {plan.day}</span>
                    {isFullyCompleted ? (
                      <span className="pill-completed-badge">✓</span>
                    ) : (
                      <span className="pill-ratio">({dayProgress.completed}/{dayProgress.total})</span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Active Day Detail Card */}
            {(() => {
              const activePlan = (report.preparationPlan || [])[selectedDayIdx];
              if (!activePlan) return null;
              const dayProgress = getDayProgress(selectedDayIdx, activePlan.tasks);
              return (
                <div className="active-day-card">
                  <div className="day-card-header">
                    <div className="day-card-title-group">
                      <span className="day-card-badge">DAY {activePlan.day}</span>
                      <h3 className="day-card-focus">{activePlan.focus}</h3>
                    </div>
                    <div className="day-card-status">
                      <span className="day-status-text">Tasks: {dayProgress.completed} of {dayProgress.total} done</span>
                    </div>
                  </div>

                  <div className="day-card-content">
                    <h4 className="tasks-section-title">Today's Action Items</h4>
                    <ul className="roadmap-tasks-list">
                      {(activePlan.tasks || []).map((task, taskIdx) => {
                        const isChecked = !!checkedTasks[`${selectedDayIdx}-${taskIdx}`];
                        return (
                          <li 
                            key={taskIdx} 
                            className={`roadmap-task-item ${isChecked ? "completed" : ""}`}
                            onClick={() => toggleTask(selectedDayIdx, taskIdx)}
                          >
                            <div className={`roadmap-checkbox ${isChecked ? "checked" : ""}`}>
                              <span className="checkmark">{isChecked ? "✓" : ""}</span>
                            </div>
                            <span className="roadmap-task-text">{task}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>

                  {/* Navigation Footer */}
                  <div className="day-card-navigation">
                    <button 
                      className="nav-button prev-day"
                      disabled={selectedDayIdx === 0}
                      onClick={() => setSelectedDayIdx(prev => Math.max(0, prev - 1))}
                    >
                      ← Previous Day
                    </button>
                    <button 
                      className="nav-button next-day"
                      disabled={selectedDayIdx === (report.preparationPlan || []).length - 1}
                      onClick={() => setSelectedDayIdx(prev => Math.min((report.preparationPlan || []).length - 1, prev + 1))}
                    >
                      Next Day →
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </main>

      {/* 3. Right Sidebar - Score and Skill Gaps */}
      <aside className="report-meta-sidebar">
        {/* Match Score */}
        <section className="meta-card score-card">
          <h3>MATCH SCORE</h3>
          
          <div className="score-container">
            <svg className="radial-progress" viewBox="0 0 100 100">
              <circle 
                className="progress-bg" 
                cx="50" 
                cy="50" 
                r="40" 
              />
              <circle 
                className="progress-bar" 
                cx="50" 
                cy="50" 
                r="40" 
                strokeDasharray={`${2 * Math.PI * 40}`}
                strokeDashoffset={`${2 * Math.PI * 40 * (1 - report.matchScore / 100)}`}
                style={{ stroke: scoreInfo.color }}
              />
              <text className="score-text" x="50" y="52" dominantBaseline="middle" textAnchor="middle">
                {report.matchScore}%
              </text>
            </svg>
          </div>

          <p className="score-evaluation" style={{ color: scoreInfo.color }}>
            {scoreInfo.text}
          </p>
        </section>

        {/* Skill Gaps */}
        <section className="meta-card skillgaps-card">
          <h3>SKILL GAPS</h3>
          <div className="gaps-list">
            {(report.skillGaps || []).length === 0 ? (
              <p className="no-gaps">No major skill gaps identified! Great fit.</p>
            ) : (
              (report.skillGaps || []).map((gap, idx) => (
                <div key={idx} className={`gap-badge severity-${gap.severity || "medium"}`}>
                  <span className="gap-name">{gap.skill}</span>
                  <span className="gap-severity-label">{gap.severity}</span>
                </div>
              ))
            )}
          </div>
        </section>
      </aside>
    </div>
  );
}

export default ReportView;
