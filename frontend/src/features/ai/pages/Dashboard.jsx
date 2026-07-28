import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../../auth/hooks/useAuth";
import { generateReport, getReports, deleteReport } from "../services/ai.api";
import ReportView from "./ReportView";
import "./Dashboard.scss";

function Dashboard() {
  const { user, handleLogout } = useAuth();
  const navigate = useNavigate();
  const [reports, setReports] = useState([]);
  const [selectedReportId, setSelectedReportId] = useState(null);
  const [showHistoryDrawer, setShowHistoryDrawer] = useState(false);
  const [showProfileCard, setShowProfileCard] = useState(false);
  
  const profileMenuRef = useRef(null);

  // Form inputs
  const [resumeFile, setResumeFile] = useState(null);
  const [jobDescription, setJobDescription] = useState("");
  const [selfDescription, setSelfDescription] = useState("");

  // UI states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(false);

  // Fetch reports on mount
  useEffect(() => {
    fetchPastReports();
  }, []);

  // Close profile dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
        setShowProfileCard(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchPastReports = async () => {
    try {
      const data = await getReports();
      setReports(data || []);
    } catch (err) {
      console.error("Failed to load reports:", err);
    }
  };

  const handleDeleteReport = async (e, reportId) => {
    e.stopPropagation();
    if (window.confirm("Are you sure you want to delete this prep session?")) {
      try {
        await deleteReport(reportId);
        setReports(prev => prev.filter(r => r._id !== reportId));
      } catch (err) {
        alert("Failed to delete prep session. Please try again.");
      }
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.type === "application/pdf") {
        setResumeFile(file);
        setError("");
      } else {
        setError("Only PDF files are supported.");
      }
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type === "application/pdf") {
        setResumeFile(file);
        setError("");
      } else {
        setError("Only PDF files are supported.");
      }
    }
  };

  const removeFile = (e) => {
    e.preventDefault();
    setResumeFile(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!jobDescription.trim()) {
      setError("Please provide a target job description.");
      return;
    }
    if (!resumeFile && !selfDescription.trim()) {
      setError("Either a Resume or a Self Description is required to generate a personalized plan.");
      return;
    }

    setLoading(true);
    try {
      const newReport = await generateReport({
        resumeFile,
        jobDescription,
        selfDescription,
      });

      await fetchPastReports();
      navigate("/reports/" + newReport._id);

      // Clear form
      setResumeFile(null);
      setJobDescription("");
      setSelfDescription("");
    } catch (err) {
      console.error("Error generating report:", err);
      const backendMessage = err.response?.data?.message;
      setError(backendMessage ? `Failed to generate report: ${backendMessage}` : "Failed to generate report. Please verify inputs or API keys.");
    } finally {
      setLoading(false);
    }
  };

  const isFormValid = jobDescription.trim() !== "" && (resumeFile !== null || selfDescription.trim() !== "");



  return (
    <div className="dashboard-container">
      {/* Premium Header */}
      <header className="dashboard-header">
        <div className="header-logo">
          <h1>INTERVIEW.AI</h1>
        </div>
        <div className="header-actions">
          <button 
            className="history-trigger-link"
            onClick={() => setShowHistoryDrawer(true)}
          >
            History ({reports.length})
          </button>
          {user && (
            <div className="user-profile-badge" ref={profileMenuRef}>
              <div 
                className={`profile-avatar ${showProfileCard ? "active" : ""}`} 
                title={user.username}
                onClick={() => setShowProfileCard(!showProfileCard)}
              >
                {user.username ? user.username[0].toUpperCase() : "U"}
              </div>

              {showProfileCard && (
                <div className="profile-dropdown-card">
                  <div className="dropdown-header">
                    <div className="avatar-large">
                      {user.username ? user.username[0].toUpperCase() : "U"}
                    </div>
                    <div className="user-meta">
                      <h4>{user.username}</h4>
                      <p>{user.email}</p>
                    </div>
                  </div>
                  <div className="dropdown-divider"></div>
                  <div className="dropdown-body">
                    <div className="stat-row">
                      <span>Generated Plans</span>
                      <strong className="stat-badge">{reports.length}</strong>
                    </div>
                    {user.createdAt && (
                      <div className="stat-row">
                        <span>Member Since</span>
                        <span className="joined-date">
                          {new Date(user.createdAt).toLocaleDateString(undefined, {
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="dropdown-divider"></div>
                  <div className="dropdown-footer">
                    <button className="button logout-link-full" onClick={handleLogout}>
                      Log Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Main Workspace content */}
      <main className="form-workspace-main">
        <div className="workspace-intro-box">
          <h2>
            Build Your Personalized <span className="highlight-pink">Interview Plan</span>
          </h2>
          <p>Get tailored questions, skill-gap analysis, and a preparation roadmap based on your resume and target role.</p>
        </div>

        {/* The Configurator Form Box */}
        <form onSubmit={handleSubmit} className="custom-plan-form-card">
          {error && <div className="form-error-banner">{error}</div>}

          <div className="split-form-grid">
            {/* Left Column - Target Job Description */}
            <div className="form-column">
              <div className="column-title-bar">
                <div className="title-left">
                  <svg className="icon-svg pink-fill" viewBox="0 0 24 24" width="20" height="20">
                    <path d="M20 6h-4V4c0-1.11-.89-2-2-2h-4c-1.11 0-2 .89-2 2v2H4c-1.11 0-1.99.89-1.99 2L2 19c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-6 0h-4V4h4v2z" />
                  </svg>
                  <h3>Target Job Description</h3>
                </div>
                <span className="badge-required">REQUIRED</span>
              </div>

              <div className="textarea-wrapper">
                <textarea
                  placeholder="Paste the full job description here...&#13;e.g. 'Senior Frontend Engineer at Google requires proficiency in React, TypeScript, and large-scale system design...'"
                  maxLength={5000}
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  required
                />
                <span className="char-counter">{jobDescription.length} / 5000 chars</span>
              </div>
            </div>

            {/* Right Column - Your Profile */}
            <div className="form-column">
              <div className="column-title-bar">
                <div className="title-left">
                  <svg className="icon-svg pink-fill" viewBox="0 0 24 24" width="20" height="20">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z" />
                  </svg>
                  <h3>Your Profile</h3>
                </div>
              </div>

              {/* Upload Resume */}
              <div className="field-group">
                <div className="label-bar">
                  <span className="field-sub-label">Upload Resume</span>
                  <span className="badge-best-results">BEST RESULTS</span>
                </div>

                <div
                  className={`file-dropzone-custom ${dragOver ? "drag-over" : ""} ${resumeFile ? "has-file" : ""}`}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                >
                  <input
                    type="file"
                    id="resume-upload"
                    accept=".pdf"
                    onChange={handleFileChange}
                    style={{ display: "none" }}
                  />
                  {resumeFile ? (
                    <div className="file-uploaded-display">
                      <span className="file-icon">📄</span>
                      <div className="file-metadata">
                        <span className="file-name">{resumeFile.name}</span>
                        <span className="file-size">({(resumeFile.size / (1024 * 1024)).toFixed(2)} MB)</span>
                      </div>
                      <button className="remove-file-btn" onClick={removeFile}>✕</button>
                    </div>
                  ) : (
                    <label htmlFor="resume-upload" className="dropzone-inner-label">
                      <svg className="cloud-icon-svg" viewBox="0 0 24 24" width="32" height="32">
                        <path fill="var(--color-accent-pink)" d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z" />
                      </svg>
                      <span className="upload-title">Click to upload or drag & drop</span>
                      <span className="upload-subtitle">PDF (Max 5MB)</span>
                    </label>
                  )}
                </div>
              </div>

              {/* OR divider */}
              <div className="or-divider-line">
                <span className="or-text">OR</span>
              </div>

              {/* Quick Self Description */}
              <div className="field-group">
                <span className="field-sub-label">Quick Self-Description</span>
                <textarea
                  className="small-textarea"
                  rows={3}
                  placeholder="Briefly describe your experience, key skills, and years of experience if you don't have a resume handy..."
                  value={selfDescription}
                  onChange={(e) => setSelfDescription(e.target.value)}
                />
              </div>

              {/* Helper blue info box */}
              <div className="blue-info-box">
                <span className="info-icon-badge">ℹ️</span>
                <p className="info-text">
                  Either a <strong>Resume</strong> or a <strong>Self Description</strong> is required to generate a personalized plan.
                </p>
              </div>
            </div>
          </div>

          {/* Form Footer */}
          <div className="form-card-footer">
            <span className="footer-generation-hint">
              Usually takes about 30 seconds
            </span>
            <button
              type="submit"
              className="button primary-button custom-generate-btn"
              disabled={!isFormValid || loading}
            >
              {loading ? (
                <>
                  <span className="spinner"></span>
                  Generating...
                </>
              ) : (
                <>
                  <span className="star-icon">★</span> Generate My Interview Strategy
                </>
              )}
            </button>
          </div>
        </form>
      </main>

      {/* History Slide-out Drawer */}
      <div className={`history-drawer-overlay ${showHistoryDrawer ? "open" : ""}`} onClick={() => setShowHistoryDrawer(false)}>
        <div className="history-drawer-content" onClick={(e) => e.stopPropagation()}>
          <div className="drawer-header">
            <h3>Past Sessions</h3>
            <button className="drawer-close-btn" onClick={() => setShowHistoryDrawer(false)}>✕</button>
          </div>
          <div className="drawer-body">
            {reports.length === 0 ? (
              <div className="empty-reports-drawer">
                <span>📂</span>
                <p>No past prep sessions found.</p>
              </div>
            ) : (
              reports.map((rep) => (
                <div
                  key={rep._id}
                  className="drawer-report-card"
                  onClick={() => {
                    navigate("/reports/" + rep._id);
                    setShowHistoryDrawer(false);
                  }}
                >
                  <div className="card-top">
                    <h4>{rep.title || "Job Interview"}</h4>
                    <span className="drawer-score-badge">{rep.matchScore}% Match</span>
                  </div>
                  <div className="card-bottom">
                    <span className="drawer-date">
                      {new Date(rep.createdAt).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                    <button 
                      className="drawer-delete-btn"
                      onClick={(e) => handleDeleteReport(e, rep._id)}
                      title="Delete Session"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Generation Loading Modal Overlay */}
      {loading && (
        <div className="loading-overlay">
          <div className="loading-content">
            <div className="pulse-loader">
              <div className="circle-pulse"></div>
              <span className="loader-sparkles">✨</span>
            </div>
            <h2>Formulating Your Roadmap...</h2>
            <p>We are analyzing your profile, scanning the job description, calculating skill gaps, and assembling your personalized study strategy.</p>
            <span className="loading-tip">This usually takes around 15 - 30 seconds.</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
