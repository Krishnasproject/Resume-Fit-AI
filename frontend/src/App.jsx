import React, { useState, useRef, useEffect } from 'react';
import './App.css';

// Load base API URL or full endpoint from environment variables
let API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/analyze';

// If API_URL is set to a base URL (e.g., https://resume-fit-ai.onrender.com),
// automatically append the correct endpoint to avoid CORS issues and 404s
if (API_URL && !API_URL.endsWith('/api/analyze') && !API_URL.endsWith('/api/analyze/')) {
  const cleanBase = API_URL.endsWith('/') ? API_URL.slice(0, -1) : API_URL;
  API_URL = `${cleanBase}/api/analyze`;
}

function App() {
  // Navigation State: 'landing', 'workspace', 'results'
  const [viewState, setViewState] = useState('landing');

  // Form state
  const [resumeFile, setResumeFile] = useState(null);
  const [jobDescription, setJobDescription] = useState('');
  
  // UI States
  const [dragActive, setDragActive] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // Results state
  const [result, setResult] = useState(null);
  const [scoreTier, setScoreTier] = useState('low'); // low, medium, high

  const fileInputRef = useRef(null);

  // Determine score tier when result is set
  useEffect(() => {
    if (result) {
      const score = result.overall_score;
      if (score >= 75) {
        setScoreTier('high');
      } else if (score >= 50) {
        setScoreTier('medium');
      } else {
        setScoreTier('low');
      }
    }
  }, [result]);

  // Handle file drag events
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  // Handle dropped files
  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  // Handle selected files
  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  // Validate file is PDF
  const validateAndSetFile = (file) => {
    setError(null);
    if (file.type !== "application/pdf" && !file.name.endsWith(".pdf")) {
      setError({
        title: "Invalid File Type",
        message: "Only PDF resumes are supported. Please upload a PDF file."
      });
      setResumeFile(null);
      return;
    }
    setResumeFile(file);
    setViewState('workspace');
  };

  const removeFile = (e) => {
    e.stopPropagation();
    setResumeFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Format file size
  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Submit for analysis
  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!resumeFile || jobDescription.trim().length < 100) return;

    setIsLoading(true);
    setError(null);
    setResult(null);

    const formData = new FormData();
    formData.append('resume', resumeFile);
    formData.append('job_description', jobDescription);

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'Something went wrong during analysis.');
      }

      setResult(data);
      setViewState('results');
    } catch (err) {
      console.error(err);
      setError({
        title: "Analysis Failed",
        message: err.message || "Failed to connect to the backend server. Please verify the server is running."
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setResult(null);
    setResumeFile(null);
    setJobDescription('');
    setError(null);
    setViewState('landing');
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Circular progress calculations
  const radius = 45;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = result
    ? circumference - (result.overall_score / 100) * circumference
    : circumference;

  return (
    <div className={`app-viewport-wrapper view-state-${viewState}`}>
      {/* 12px Black Tactical Viewport Frame */}
      <div className="fixed-viewport-border"></div>

      {/* Top Navigation */}
      <nav className="nexa-nav">
        <div className="nav-content">
          <div className="brand-group">
            <span className="brand-logo" onClick={handleReset}>
              RESUMEFIT<span className="brand-logo-alt">.AI</span>
            </span>
            <span className="brand-ver-badge">V2.04_NEXA</span>
          </div>

          <div className="nav-actions">
            {viewState === 'landing' && (
              <button className="btn-nav" onClick={() => setViewState('workspace')}>INITIALIZE</button>
            )}
            {viewState === 'workspace' && (
              <button 
                className="btn-nav" 
                onClick={handleSubmit} 
                disabled={!resumeFile || jobDescription.trim().length < 100}
              >
                INITIALIZE
              </button>
            )}
            {viewState === 'results' && (
              <button className="btn-nav" onClick={handleReset}>START_SESSION</button>
            )}
          </div>
        </div>
      </nav>

      {/* Sidebar - ONLY visible in results mode, dashboard & analytics only */}
      {viewState === 'results' && (
        <aside className="nexa-sidebar">
          <div className="sidebar-section">
            <h3 className="technical-label text-muted">Core_Modules</h3>
            <nav className="sidebar-nav">
              <span className="sidebar-link active">
                <span className="mono-tech">DASHBOARD</span>
                <span className="material-symbols-outlined">grid_view</span>
              </span>
            </nav>
          </div>

          <div className="sidebar-footer">
            <div className="input-queue-container">
              <div className="technical-label text-muted">Input_Queue</div>
              <button className="btn-sidebar-upload" onClick={handleReset}>
                <span className="material-symbols-outlined">restart_alt</span>
                NEW_SESSION
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* Main Content Pane */}
      <main className={`nexa-main ${viewState === 'results' ? 'has-sidebar' : 'no-sidebar'}`}>
        <div className="main-viewport-content">
          
          {/* Error Banner */}
          {error && (
            <div className="error-banner nexa-module">
              <span className="material-symbols-outlined error-icon">priority_high</span>
              <div>
                <div className="error-title font-display">{error.title}</div>
                <div className="error-msg font-mono">{error.message}</div>
              </div>
            </div>
          )}

          {/* LOADING PANEL */}
          {isLoading && (
            <div className="nexa-module loading-panel">
              <div className="absolute-grid-overlay"></div>
              <div className="loading-indicator">
                <div className="loading-spinner"></div>
                <div className="loading-pulse"></div>
              </div>
              <h3 className="loading-title font-display">SYSTEM_PROCESS: ENGAGED</h3>
              <p className="loading-description font-mono">
                [ANALYSIS] RUNNING_ATS_RUBRIC_SYNTHESIS... GEMINI IS PARSING EXPERIENCE BLOCKS AND EXTRACTING KEYWORD DELTAS. ESTIMATED COMPLETION: 5.0s.
              </p>
            </div>
          )}

          {/* --- LANDING VIEW --- */}
          {!isLoading && viewState === 'landing' && (
            <div className="landing-view-container">
              {/* Hero Section */}
              <section className="landing-hero">
                <div className="landing-hud-left">
                  <span>COORD: 51.5074° N</span>
                  <span>EST: 2024.SYS</span>
                </div>
                <div className="landing-hud-right">
                  <span>START +11.758</span>
                  <span>SYS.RUN_1.0</span>
                </div>

                <div className="hero-content-center">
                  <div className="inline-flex items-center gap-3 px-4 py-1.5 border border-outline bg-black mb-8">
                    <div className="w-2 h-2 bg-white animate-pulse"></div>
                    <span className="technical-label text-white">NEXT-GEN ATS SYNTHESIS ENGINE</span>
                  </div>
                  <h1 className="display-heading hero-title uppercase">
                    Optimize Your <br/>Career with <span className="text-white/30">Precision AI</span>
                  </h1>
                  <p className="font-mono text-sm text-on-surface-variant max-w-xl mx-auto mb-10 uppercase tracking-tight">
                    [ANALYSIS] Engineer your future with the most advanced JD-to-Resume synthesis engine. 
                    <br/>High-performance output for technical professionals.
                  </p>

                  <div className="hero-cta-outer-frame">
                    <div className="hero-cta-inner-box">
                      <span className="material-symbols-outlined cta-link-icon">link</span>
                      <input 
                        className="hero-cta-input" 
                        placeholder="INPUT_URL: [LINKEDIN_JOB_PATH]" 
                        type="text"
                        onClick={() => setViewState('workspace')}
                      />
                      <button 
                        className="hero-cta-btn"
                        onClick={() => setViewState('workspace')}
                      >
                        EXECUTE_ANALYSIS
                        <span className="material-symbols-outlined text-sm">arrow_forward</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="hero-scroll-indicator">
                  <span className="technical-label text-[8px]">Scroll to Explore</span>
                  <div className="scroll-indicator-line"></div>
                </div>
              </section>

              {/* Bento Features Grid */}
              <section className="bento-grid">
                
                {/* Bento Item 1 */}
                <div className="nexa-module bento-item col-span-7">
                  <div className="absolute-card-tag">DATA_STRUCT_01</div>
                  <div className="bento-inner">
                    <div className="bento-icon-box mb-6">
                      <span className="material-symbols-outlined">schema</span>
                    </div>
                    <h3 className="display-heading text-2xl mb-4 uppercase">Structured LLM Outputs</h3>
                    <p className="font-mono text-xs text-on-surface-variant mb-6 uppercase">
                      Our engine restructures resume data into validated career schemas designed for high-end Applicant Tracking Systems.
                    </p>
                  </div>
                  <div className="bento-code-preview font-mono relative">
                    <pre className="text-white/60 text-[10px] leading-relaxed">
{`{ 
  "identity": "senior_engineer",
  "optimization": 0.98,
  "experience": [
    {
      "role": "Lead Systems Architect",
      "impact": "45% latency reduction"
    }
  ]
}`}
                    </pre>
                    <div className="code-preview-footer border-t border-outline mt-4 pt-2 flex justify-between items-center">
                      <span className="technical-label text-white/30">VALIDATED_SCHEMA</span>
                      <span className="technical-label text-white">PASS_01</span>
                    </div>
                  </div>
                </div>

                {/* Bento Item 2 */}
                <div className="nexa-module bento-item col-span-5 flex flex-col justify-between">
                  <div className="absolute-card-tag">AUDIT_LOG_02</div>
                  <div className="bento-inner">
                    <div className="bento-icon-box mb-6">
                      <span className="material-symbols-outlined">verified</span>
                    </div>
                    <h3 className="display-heading text-2xl mb-4 uppercase">Strict ATS Rubric</h3>
                    <p className="font-mono text-xs text-on-surface-variant mb-6 uppercase">
                      Score your resume against a military-grade rubric that accounts for parsing errors.
                    </p>
                  </div>
                  <div className="bento-progress-stats">
                    <div className="bento-stat-row">
                      <span className="technical-label text-on-surface-variant">Keyword_Density</span>
                      <div className="stat-progress-bar-wrapper">
                        <div className="stat-progress-bar-track">
                          <div className="stat-progress-bar-fill" style={{ width: '94%' }}></div>
                        </div>
                        <span className="font-mono text-white text-xs">94%</span>
                      </div>
                    </div>
                    <div className="bento-stat-row">
                      <span className="technical-label text-on-surface-variant">Parser_Fidelity</span>
                      <span className="font-mono text-white text-[10px]">CRITICAL_EXCELLENT</span>
                    </div>
                  </div>
                </div>

                {/* Bento Item 3 */}
                <div className="nexa-module bento-item col-span-4">
                  <div className="absolute-card-tag">INFRA_03</div>
                  <div className="bento-icon-box mb-6">
                    <span className="material-symbols-outlined text-white/50">shield</span>
                  </div>
                  <h4 className="display-heading text-lg mb-3 uppercase">Defensive Layers</h4>
                  <p className="font-mono text-xs text-on-surface-variant uppercase">
                    Professional-tier rate limiting and retry mechanisms ensure analysis uptime during peak loads.
                  </p>
                </div>

                {/* Bento Item 4 */}
                <div className="nexa-module bento-item col-span-8 flex flex-col justify-end bg-gradient-overlay">
                  <div className="absolute-card-tag">SYNTHESIS_VIEWPORT</div>
                  <p className="display-heading text-xl text-white max-w-md uppercase">
                    Real-time transformation of career history into mission-critical documents.
                  </p>
                </div>

              </section>

              {/* Scoring Metrics Section */}
              <section className="scoring-metrics-section">
                <div className="flex flex-col md:flex-row justify-between items-end gap-6 mb-12">
                  <div>
                    <span className="technical-label text-muted mb-2 block">EVAL_PARAMETERS_001</span>
                    <h2 className="display-heading text-3xl uppercase">Granular Scoring Engine</h2>
                    <p className="font-mono text-xs text-on-surface-variant uppercase mt-1">
                      Profiles analyzed across critical metrics used by modern recruitment algorithms.
                    </p>
                  </div>
                </div>

                <div className="metrics-grid">
                  <div className="nexa-module metric-tile">
                    <div className="flex justify-between items-start mb-8">
                      <span className="technical-label text-white/40">METRIC_01</span>
                      <span className="font-mono text-white text-xs">+18 PTS</span>
                    </div>
                    <h5 className="display-heading text-sm text-white mb-2 uppercase">Impact</h5>
                    <div className="w-full h-1 bg-outline-variant">
                      <div className="w-3/4 h-full bg-white"></div>
                    </div>
                  </div>

                  <div className="nexa-module metric-tile">
                    <div className="flex justify-between items-start mb-8">
                      <span className="technical-label text-white/40">METRIC_02</span>
                      <span className="font-mono text-white text-xs">+24 PTS</span>
                    </div>
                    <h5 className="display-heading text-sm text-white mb-2 uppercase">Relevance</h5>
                    <div className="w-full h-1 bg-outline-variant">
                      <div className="w-full h-full bg-white/40"></div>
                    </div>
                  </div>

                  <div className="nexa-module metric-tile">
                    <div className="flex justify-between items-start mb-8">
                      <span className="technical-label text-white/40">METRIC_03</span>
                      <span className="font-mono text-white text-xs">STATUS: OK</span>
                    </div>
                    <h5 className="display-heading text-sm text-white mb-2 uppercase">Fidelity</h5>
                    <div className="w-full h-1 bg-outline-variant">
                      <div className="w-[90%] h-full bg-white"></div>
                    </div>
                  </div>

                  <div className="nexa-module metric-tile">
                    <div className="flex justify-between items-start mb-8">
                      <span className="technical-label text-white/40">METRIC_04</span>
                      <span className="font-mono text-white text-xs">LOW_RISK</span>
                    </div>
                    <h5 className="display-heading text-sm text-white mb-2 uppercase">Redundancy</h5>
                    <div className="w-full h-1 bg-outline-variant">
                      <div className="w-1/4 h-full bg-white"></div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Bottom Upload Dropzone */}
              <section className="landing-upload-section">
                <div 
                  className="nexa-module landing-upload-card"
                  onClick={() => setViewState('workspace')}
                >
                  <div className="absolute-card-tag">UPLOADER_MODULE_V4</div>
                  <div className="w-16 h-16 border border-outline flex items-center justify-center mb-6 mx-auto group-hover:border-white transition-all">
                    <span className="material-symbols-outlined text-3xl text-white/40">upload_file</span>
                  </div>
                  <h3 className="display-heading text-2xl text-white mb-4 uppercase">Drop your current Resume</h3>
                  <p className="font-mono text-xs text-on-surface-variant mb-8 max-w-xs mx-auto uppercase">
                    PDF format supported. Our parser will instantly digitize your career trajectory.
                  </p>
                  <button className="px-8 py-3 border border-white text-black bg-white technical-label font-bold hover:bg-black hover:text-white transition-all">
                    SELECT_SOURCE_FILE
                  </button>
                  <div className="absolute bottom-6 right-6">
                    <div className="hud-barcode opacity-10"></div>
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* --- WORKSPACE VIEW --- */}
          {!isLoading && viewState === 'workspace' && (
            <div className="workspace-view-container">
              <header className="workspace-header mb-8">
                <h1 className="display-heading text-4xl font-extrabold uppercase">Analyzer Workspace</h1>
                <p className="font-mono text-xs text-on-surface-variant uppercase mt-2">
                  [SYSTEM STATUS: ACTIVE] PRECISION ENGINEERING FOR PROFESSIONAL IDENTITIES. APPLYING NEXA-GRADE ALGORITHMS TO CAREER DATASETS.
                </p>
              </header>

              <div className="workspace-grid">
                
                {/* Module 1: Resume Source */}
                <div className="nexa-module workspace-card">
                  <span className="absolute-card-tag">MODULE_01</span>
                  <div className="workspace-card-header mb-4">
                    <h3 className="font-display text-sm font-bold uppercase tracking-wider">RESUME_SOURCE</h3>
                    <span className="material-symbols-outlined text-white/40">description</span>
                  </div>

                  <div 
                    className={`workspace-upload-zone ${dragActive ? 'active' : ''} ${resumeFile ? 'has-file' : ''}`}
                    onDragEnter={handleDrag}
                    onDragOver={handleDrag}
                    onDragLeave={handleDrag}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current.click()}
                  >
                    <input 
                      ref={fileInputRef}
                      type="file" 
                      style={{ display: 'none' }} 
                      accept=".pdf"
                      onChange={handleFileChange}
                    />

                    <div className="upload-indicator-circle mb-4">
                      <span className="material-symbols-outlined text-2xl">
                        {resumeFile ? 'verified' : 'upload'}
                      </span>
                    </div>

                    {resumeFile ? (
                      <div className="file-meta font-mono">
                        <p className="file-meta-name text-xs">{resumeFile.name}</p>
                        <p className="file-meta-size text-[10px]">{formatFileSize(resumeFile.size)}</p>
                        <button 
                          type="button" 
                          className="btn-nexa-secondary mt-4 text-[9px] py-1 px-3" 
                          onClick={removeFile}
                        >
                          REMOVE_FILE
                        </button>
                      </div>
                    ) : (
                      <div className="upload-prompts">
                        <p className="upload-prompt-title text-xs">INPUT PDF DATA</p>
                        <p className="upload-prompt-subtitle text-[10px] text-muted">SUPPORTED FORMATS: PDF / RAW TEXT / 5MB LIMIT</p>
                        <button className="btn-nexa-secondary mt-4 text-[9px] py-1.5 px-4">SELECT SOURCE</button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Module 2: Target Criteria */}
                <div className="nexa-module workspace-card">
                  <span className="absolute-card-tag">MODULE_02</span>
                  <div className="workspace-card-header mb-4">
                    <h3 className="font-display text-sm font-bold uppercase tracking-wider">TARGET_CRITERIA</h3>
                    <span className="material-symbols-outlined text-white/40">terminal</span>
                  </div>

                  <div className="jd-textarea-container h-[250px]">
                    <textarea
                      className="jd-textarea font-mono"
                      placeholder=">> PASTE JOB DESCRIPTION HERE..."
                      value={jobDescription}
                      onChange={(e) => setJobDescription(e.target.value)}
                    />
                    <div className="mt-2 text-[9px] font-mono text-muted flex justify-between items-center">
                      <span>AUTOMATED EXTRACTION ENGINE ACTIVE.</span>
                      <span className={jobDescription.length >= 100 ? 'text-success' : ''}>
                        {jobDescription.length} CHARS
                      </span>
                    </div>
                  </div>
                </div>

              </div>

              {/* Execute Action Button */}
              <div className="workspace-execute-section text-center mt-10">
                <button 
                  className="btn-execute-large font-display"
                  onClick={handleSubmit}
                  disabled={!resumeFile || jobDescription.trim().length < 100}
                >
                  EXECUTE ANALYSIS
                  <span className="material-symbols-outlined">arrow_forward</span>
                </button>

                <div className="flex justify-center gap-8 mt-4 font-mono text-[9px] text-muted uppercase">
                  <span>[✓] S&L_ENCRYPTION</span>
                  <span>[✓] ATS_OPTIMIZED</span>
                  <span>[✓] NEXA_VETTED</span>
                </div>
              </div>

              {/* Bottom features list */}
              <div className="workspace-features-grid mt-16 grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="nexa-module feature-card-small">
                  <span className="material-symbols-outlined text-lg mb-2">grid_view</span>
                  <h4 className="font-display text-xs font-bold uppercase mb-1">Keyword Heatmap</h4>
                  <p className="font-mono text-[10px] text-muted">Cross-reference industry taxonomies to eliminate conceptual gaps.</p>
                </div>
                <div className="nexa-module feature-card-small">
                  <span className="material-symbols-outlined text-lg mb-2">edit_note</span>
                  <h4 className="font-display text-xs font-bold uppercase mb-1">STAR Refactoring</h4>
                  <p className="font-mono text-[10px] text-muted">Quantify impact metrics through structural narrative optimization.</p>
                </div>
                <div className="nexa-module feature-card-small">
                  <span className="material-symbols-outlined text-lg mb-2">diversity_3</span>
                  <h4 className="font-display text-xs font-bold uppercase mb-1">Cultural Alignment</h4>
                  <p className="font-mono text-[10px] text-muted">Linguistic tone analysis aligned with organization hierarchy.</p>
                </div>
              </div>
            </div>
          )}

          {/* --- RESULTS VIEW --- */}
          {!isLoading && viewState === 'results' && result && (
            <div className="results-panel">
              
              {/* Overview Row */}
              <div className="results-overview">
                
                {/* Score Display Card */}
                <div className="nexa-module score-card">
                  <span className="absolute-card-tag">SCORE_OUT_01</span>
                  <div className="radial-score-container">
                    <svg className="radial-score-svg" viewBox="0 0 100 100">
                      <circle className="radial-score-bg" cx="50" cy="50" r={radius}></circle>
                      <circle 
                        className={`radial-score-progress score-${scoreTier}`} 
                        cx="50" 
                        cy="50" 
                        r={radius}
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeDashoffset}
                      ></circle>
                      <circle className="radial-score-dashed-ring" cx="50" cy="50" r={48}></circle>
                    </svg>
                    <div className="score-text-inner">
                      <span className="score-val font-display">{result.overall_score}</span>
                      <span className="score-lbl font-mono">SCORE</span>
                    </div>
                  </div>
                  <div className="score-tier-rating font-mono">
                    ALIGNMENT: <span className={`text-${scoreTier}`}>{scoreTier.toUpperCase()}</span>
                  </div>
                </div>

                {/* Rubric Categories Score Bars */}
                <div className="nexa-module category-breakdown-card">
                  <span className="absolute-card-tag">EVAL_RUBRIC_02</span>
                  <h3 className="panel-card-title font-display">Rubric Breakdown</h3>
                  
                  <div className="categories-grid">
                    {result.categories.map((cat, idx) => {
                      let catTier = 'low';
                      if (cat.score >= 19) catTier = 'high';
                      else if (cat.score >= 13) catTier = 'medium';

                      return (
                        <div key={idx} className="category-card-nexa">
                          <div className="category-card-header font-mono">
                            <span className="cat-name">{cat.name}</span>
                            <span className={`cat-score-badge ${catTier}`}>
                              {cat.score}/{cat.max}
                            </span>
                          </div>
                          <div className="cat-progress-track">
                            <div 
                              className={`cat-progress-bar ${catTier}`}
                              style={{ width: `${(cat.score / cat.max) * 100}%` }}
                            ></div>
                          </div>
                          <p className="cat-explanation font-mono">{cat.explanation}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>

              </div>

              {/* Missing Keywords Alignment Matrix */}
              <div className="nexa-module keywords-panel">
                <span className="absolute-card-tag">ALIGNMENT_MATRIX_03</span>
                <h3 className="panel-card-title font-display">
                  <span className="material-symbols-outlined">analytics</span>
                  Missing Keywords & Skills
                </h3>
                <p className="panel-section-desc font-mono">
                  THE FOLLOWING TERMS WERE ABSENT OR UNDERREPRESENTED IN THE RESUME CORPUS RELATIVE TO THE JOB DESCRIPTOR MATRIX:
                </p>
                
                {result.missing_keywords && result.missing_keywords.length > 0 ? (
                  <div className="keywords-flex-container">
                    {result.missing_keywords.map((kw, idx) => (
                      <span key={idx} className="keyword-badge-nexa font-mono">
                        <span className="material-symbols-outlined icon-badge">close</span>
                        {kw.toUpperCase()}
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="keyword-match-complete font-mono">
                    <span className="material-symbols-outlined icon-badge">verified</span>
                    KEYWORD MATCH 100%: ALL TARGET MATRIX NODES PRESENT IN THE SOURCE DOCUMENT.
                  </div>
                )}
              </div>

              {/* Weaknesses and Suggestions Grid */}
              <div className="feedback-split-grid">
                
                {/* Weaknesses */}
                <div className="nexa-module feedback-card">
                  <span className="absolute-card-tag">CRIT_ANOMALIES</span>
                  <h3 className="panel-card-title font-display text-danger">
                    <span className="material-symbols-outlined">priority_high</span>
                    Key Weaknesses
                  </h3>
                  <ul className="feedback-list-nexa font-mono">
                    {result.weaknesses && result.weaknesses.map((weakness, idx) => (
                      <li key={idx} className="feedback-item-nexa weakness">
                        <span className="item-index">0{idx + 1}/</span>
                        <div className="item-text">{weakness}</div>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Suggestions */}
                <div className="nexa-module feedback-card">
                  <span className="absolute-card-tag">OPTIMIZE_NODES</span>
                  <h3 className="panel-card-title font-display text-success">
                    <span className="material-symbols-outlined">layers</span>
                    Actionable Suggestions
                  </h3>
                  <ol className="feedback-list-nexa font-mono">
                    {result.improvement_suggestions && result.improvement_suggestions.map((suggestion, idx) => (
                      <li key={idx} className="feedback-item-nexa suggestion">
                        <span className="item-index">0{idx + 1}/</span>
                        <div className="item-text">{suggestion}</div>
                      </li>
                    ))}
                  </ol>
                </div>

              </div>

              {/* Bottom Actions */}
              <div className="results-actions-nexa">
                <button type="button" className="btn-nexa-secondary" onClick={() => setViewState('workspace')}>
                  <span className="material-symbols-outlined">restart_alt</span>
                  ANALYZE_ANOTHER_RESUME
                </button>
              </div>

            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="nexa-footer">
        <div className="footer-content">
          <div className="footer-brand font-display">RESUMEFIT AI</div>
          <div className="footer-meta font-mono">
            EST. 2026 // SYSTEM_READY // SECURE_STATELESS_MODE
          </div>
          </div>
      </footer>
    </div>
  );
}

export default App;
