import React, { useState, useEffect, useContext, useRef } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Rocket, UserPlus, Trash2, HelpCircle, Plus, Search, Filter, Sliders, ChevronLeft, ChevronRight, X, Sparkles, Database, CheckSquare, Square, Mail, Clock, CheckCircle, XCircle, AlertTriangle, MessageSquare, Minimize2, Maximize2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '../config';

const POPULAR_SKILLS = ["React", "Node.js", "Python", "AWS", "Docker", "Kubernetes", "TypeScript", "Next.js", "Swift", "PostgreSQL", "FastAPI"];

const OUTREACH_TEMPLATES = {
  tech: {
    subject: "Exciting {{role}} opportunity at ACME Corp — matched on {{skills}}",
    instructions: "Highlight our remote-first culture, flexible working hours, and state-of-the-art AI tooling. Focus on how their skills in {{skills}} align with our tech stack."
  },
  growth: {
    subject: "Interested in scaling with us, {{firstName}}? New {{role}} open",
    instructions: "Emphasize our recent Series A funding, rapid scaling, and high-impact ownership structure. Mention equity options."
  },
  direct: {
    subject: "Quick question about your {{role}} experience, {{firstName}}",
    instructions: "Keep it super personal and conversational. Ask about their recent projects in {{skills}} and invite them to a quick 15-min chat."
  }
};

const STATUS_CONFIG = {
  PENDING:         { label: 'Queued',          color: '#64748b', icon: Clock },
  PROCESSING:      { label: 'AI Drafting',     color: '#a855f7', icon: Clock },
  PENDING_REVIEW:  { label: 'Needs Review',    color: '#f59e0b', icon: AlertTriangle },
  EMAILING:        { label: 'Sending...',      color: '#3b82f6', icon: Mail },
  EMAILED:         { label: 'Delivered',       color: '#10b981', icon: CheckCircle },
  REPLIED:         { label: 'Replied',         color: '#06b6d4', icon: MessageSquare },
  REJECTED:        { label: 'Declined',        color: '#ef4444', icon: XCircle },
  ESCALATED:       { label: 'Escalated',       color: '#f97316', icon: AlertTriangle },
};

function StatusBadge({ status }) {
  const config = STATUS_CONFIG[status] || { label: status, color: '#64748b', icon: Clock };
  const Icon = config.icon;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: '4px',
      background: `${config.color}15`, color: config.color,
      padding: '2px 8px', borderRadius: '4px', fontSize: '0.7rem',
      fontFamily: 'var(--font-mono)', fontWeight: 600,
      border: `1px solid ${config.color}30`
    }}>
      <Icon size={10} /> {config.label}
    </span>
  );
}

// Programmatic Generator for 120 Candidates to quickly populate the pool
const generateDemoCandidates = () => {
  const firstNames = ["James", "Mary", "John", "Patricia", "Robert", "Jennifer", "Michael", "Linda", "William", "Elizabeth", "David", "Barbara", "Richard", "Susan", "Joseph", "Jessica", "Thomas", "Sarah", "Charles", "Karen", "Christopher", "Nancy", "Daniel", "Lisa", "Matthew", "Betty", "Anthony", "Margaret", "Mark", "Sandra"];
  const lastNames = ["Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Rodriguez", "Martinez", "Hernandez", "Lopez", "Gonzalez", "Wilson", "Anderson", "Thomas", "Taylor", "Moore", "Jackson", "Martin", "Lee", "Perez", "Thompson", "White", "Harris", "Sanchez", "Clark", "Ramirez", "Lewis", "Robinson"];
  const roles = ["Senior Frontend Developer", "Backend Architect", "DevOps Engineer", "Machine Learning Engineer", "Full Stack Developer", "Data Scientist", "iOS Engineer", "Product Manager"];
  
  const skillsPool = {
    "Senior Frontend Developer": ["React", "TypeScript", "Next.js", "TailwindCSS", "Redux", "Web accessibility", "GraphQL"],
    "Backend Architect": ["Node.js", "Express", "PostgreSQL", "Redis", "Docker", "MongoDB", "Kubernetes", "AWS"],
    "DevOps Engineer": ["Terraform", "Docker", "Kubernetes", "AWS", "CI/CD", "GitHub Actions", "Linux", "Prometheus"],
    "Machine Learning Engineer": ["Python", "PyTorch", "TensorFlow", "FastAPI", "NLP", "LLM fine-tuning", "SQL"],
    "Full Stack Developer": ["React", "Node.js", "Express", "MongoDB", "JavaScript", "CSS", "REST APIs"],
    "Data Scientist": ["Python", "R", "Pandas", "Scikit-Learn", "SQL", "Tableau", "Machine Learning"],
    "iOS Engineer": ["Swift", "SwiftUI", "Objective-C", "CocoaPods", "Xcode", "Git"],
    "Product Manager": ["Agile", "Jira", "Product Strategy", "User Research", "Scrum", "Analytics"]
  };
  
  const statuses = ["PENDING", "PENDING_REVIEW", "EMAILED", "REPLIED", "REJECTED"];
  
  const list = [];
  
  // Prepended real Gmail placeholders for testing
  const realGmails = [
    { email: "your.gmail.here1@gmail.com", firstName: "RealCandidate", lastName: "One", role: "Senior Frontend Developer" },
    { email: "your.gmail.here2@gmail.com", firstName: "RealCandidate", lastName: "Two", role: "Backend Architect" }
  ];

  realGmails.forEach((cand) => {
    const skills = skillsPool[cand.role].slice(0, 4);
    const experienceYears = 5;
    const confidenceScore = 0.88;
    list.push({
      email: cand.email,
      firstName: cand.firstName,
      lastName: cand.lastName,
      role: cand.role,
      skills,
      experienceYears,
      confidenceScore,
      status: "PENDING",
      metadata: {
        skills: skills.join(', '),
        experience: `${experienceYears} years of experience in ${cand.role.toLowerCase()} roles.`,
        source: 'Import'
      }
    });
  });

  for (let i = 0; i < 120; i++) {
    const fName = firstNames[Math.floor(Math.random() * firstNames.length)];
    const lName = lastNames[Math.floor(Math.random() * lastNames.length)];
    const email = `${fName.toLowerCase()}.${lName.toLowerCase()}${i}@example.com`;
    const role = roles[Math.floor(Math.random() * roles.length)];
    const skills = skillsPool[role].slice(0, 3 + Math.floor(Math.random() * 3)); // 3 to 5 skills
    const experienceYears = 2 + Math.floor(Math.random() * 12); // 2-13 years
    const confidenceScore = parseFloat((0.4 + Math.random() * 0.55).toFixed(2)); // 0.40 - 0.95
    
    list.push({
      email,
      firstName: fName,
      lastName: lName,
      role,
      skills,
      experienceYears,
      confidenceScore,
      status: "PENDING",
      metadata: {
        skills: skills.join(', '),
        experience: `${experienceYears} years of experience in ${role.toLowerCase()} roles.`,
        source: 'Import'
      }
    });
  }
  return list;
};

export default function CampaignLaunch() {
  const { token, user } = useContext(AuthContext);
  const navigate = useNavigate();
  const { addToast } = useToast();

  const hasCheckedSession = useRef(false);
  const [showRestoreModal, setShowRestoreModal] = useState(false);
  const [isWipingDatabase, setIsWipingDatabase] = useState(false);

  // Minimized Panels state
  const [minimizedPanels, setMinimizedPanels] = useState({
    filters: false,
    pool: false,
    setup: false
  });
  const [showResetModal, setShowResetModal] = useState(false);

  const toggleMinimize = (panel) => {
    setMinimizedPanels(prev => ({
      ...prev,
      [panel]: !prev[panel]
    }));
  };

  const minimizedList = [];
  const expandedList = [];
  if (minimizedPanels.filters) minimizedList.push('filters'); else expandedList.push('filters');
  if (minimizedPanels.pool) minimizedList.push('pool'); else expandedList.push('pool');
  if (minimizedPanels.setup) minimizedList.push('setup'); else expandedList.push('setup');

  const numMinimized = minimizedList.length;
  const numExpanded = expandedList.length;

  const getPanelStyle = (panelName) => {
    const isMin = minimizedPanels[panelName];
    return {
      order: isMin ? 1 : 2
    };
  };

  // Campaign config state
  const [campaignName, setCampaignName] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [subjectTemplate, setSubjectTemplate] = useState('');
  const [aiInstructions, setAiInstructions] = useState('Highlight our remote-first culture, flexible working hours, and state-of-the-art AI tooling.');
  
  // Candidates and pool queries
  const [candidates, setCandidates] = useState([]);
  const [totalCandidates, setTotalCandidates] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);

  // Filters State
  const [searchText, setSearchText] = useState('');
  const [searchRole, setSearchRole] = useState('');
  const [minScore, setMinScore] = useState(0);
  const [minExperience, setMinExperience] = useState(0);
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [customSkill, setCustomSkill] = useState('');

  // Single Candidate Form State
  const [showAddForm, setShowAddForm] = useState(false);
  const [candEmail, setCandEmail] = useState('');
  const [candFirstName, setCandFirstName] = useState('');
  const [candLastName, setCandLastName] = useState('');
  const [candRole, setCandRole] = useState('');
  const [candExp, setCandExp] = useState('');
  const [candSkills, setCandSkills] = useState('');
  const [candTags, setCandTags] = useState('');

  // Selection state
  const [selectedCandidateIds, setSelectedCandidateIds] = useState(new Set());
  const [selectAllMatching, setSelectAllMatching] = useState(false);

  // Load pool candidates on query dependency changes
  useEffect(() => {
    if (token) {
      fetchPoolCandidates(false, page);
    }
  }, [token, page, selectedSkills, minScore, minExperience]);

  const fetchPoolCandidates = async (explicitSearch = false, pageToFetch = page) => {
    setLoading(true);
    try {
      // Build filter parameters
      const params = new URLSearchParams();
      params.append('page', pageToFetch);
      params.append('limit', limit);
      
      if (selectedSkills.length > 0) params.append('skills', selectedSkills.join(','));
      if (minScore > 0) params.append('minScore', (minScore / 100).toFixed(2));
      if (minExperience > 0) params.append('minExperience', minExperience);
      if (searchRole) params.append('role', searchRole);
      if (searchText) params.append('search', searchText);

      const res = await fetch(`${API_BASE_URL}/api/campaigns/candidates/pool?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch candidate pool');
      
      setCandidates(data.candidates);
      setTotalCandidates(data.total);
      setTotalPages(data.pages);
      
      // On initial mount check if there is an active candidate pool in DB
      if (!hasCheckedSession.current) {
        hasCheckedSession.current = true;
        if (data.total > 0) {
          setShowRestoreModal(true);
        }
      }
      
      // If we did an explicit search, reset selection or update
      if (explicitSearch) {
        setSelectedCandidateIds(new Set());
        setSelectAllMatching(false);
      }
    } catch (err) {
      console.error(err);
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchPoolCandidates(true, 1);
  };

  const handleResetFilters = () => {
    setSearchText('');
    setSearchRole('');
    setMinScore(0);
    setMinExperience(0);
    setSelectedSkills([]);
    setPage(1);
    setSelectedCandidateIds(new Set());
    setSelectAllMatching(false);
    // Timeout to wait for state reset
    setTimeout(() => fetchPoolCandidates(true, 1), 50);
  };

  // Skill chip handlers
  const handleToggleSkill = (skill) => {
    if (selectedSkills.includes(skill)) {
      setSelectedSkills(selectedSkills.filter(s => s !== skill));
    } else {
      setSelectedSkills([...selectedSkills, skill]);
    }
    setPage(1);
  };

  const handleAddCustomSkill = (e) => {
    e.preventDefault();
    if (customSkill && !selectedSkills.includes(customSkill)) {
      setSelectedSkills([...selectedSkills, customSkill]);
      setCustomSkill('');
      setPage(1);
    }
  };



  // Selection Handlers
  const handleToggleCandidate = (id) => {
    const nextSet = new Set(selectedCandidateIds);
    if (nextSet.has(id)) {
      nextSet.delete(id);
      setSelectAllMatching(false);
    } else {
      nextSet.add(id);
    }
    setSelectedCandidateIds(nextSet);
  };

  const handleSelectPage = () => {
    const nextSet = new Set(selectedCandidateIds);
    const allPageSelected = candidates.every(c => nextSet.has(c._id));
    
    candidates.forEach(c => {
      if (allPageSelected) {
        nextSet.delete(c._id);
      } else {
        nextSet.add(c._id);
      }
    });
    
    if (allPageSelected) {
      setSelectAllMatching(false);
    }
    setSelectedCandidateIds(nextSet);
  };

  const handleSelectAllMatching = () => {
    setSelectAllMatching(true);
    // Add all current page IDs to selection set visually
    const nextSet = new Set(selectedCandidateIds);
    candidates.forEach(c => nextSet.add(c._id));
    setSelectedCandidateIds(nextSet);
  };

  const handleClearSelection = () => {
    setSelectedCandidateIds(new Set());
    setSelectAllMatching(false);
  };

  // Demo Import trigger
  const handleImportDemoData = async () => {
    setLoading(true);
    try {
      const demoList = generateDemoCandidates();
      const res = await fetch(`${API_BASE_URL}/api/campaigns/candidates/import`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ candidates: demoList })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to import candidates');
      
      addToast(`Imported ${demoList.length} high-fidelity candidates into pool.`, 'success');
      setPage(1);
      setTimeout(() => fetchPoolCandidates(true), 200);
    } catch (err) {
      console.error(err);
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSingleCandidateAdd = async (e) => {
    e.preventDefault();
    if (!candEmail) {
      addToast("Email is required to add candidate.", "warning");
      return;
    }

    if (candExp && (parseInt(candExp) < 0 || parseInt(candExp) > 50)) {
      addToast("Please enter a valid experience level between 0 and 50 years.", "warning");
      return;
    }
    
    setLoading(true);
    
    try {
      const parsedSkills = candSkills ? candSkills.split(',').map(s => s.trim()).filter(Boolean) : [];
      const parsedTags = candTags ? candTags.split(',').map(t => t.trim()).filter(Boolean) : [];
      
      const newCandidate = {
        email: candEmail,
        firstName: candFirstName || undefined,
        lastName: candLastName || undefined,
        role: candRole || undefined,
        experienceYears: candExp ? parseInt(candExp) : undefined,
        skills: parsedSkills.length > 0 ? parsedSkills : undefined,
        tags: parsedTags.length > 0 ? parsedTags : undefined,
        source: 'Manual'
      };
      
      const res = await fetch(`${API_BASE_URL}/api/campaigns/candidates/import`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ candidates: [newCandidate] })
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add candidate');
      
      addToast(`Candidate ${candEmail} successfully added to database pool.`, 'success');
      
      // Clear form inputs and collapse
      setCandEmail('');
      setCandFirstName('');
      setCandLastName('');
      setCandRole('');
      setCandExp('');
      setCandSkills('');
      setCandTags('');
      setShowAddForm(false);
      
      // Refresh candidate list
      setPage(1);
      fetchPoolCandidates(true, 1);
    } catch (err) {
      console.error(err);
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const handleConfirmFreshStart = async () => {
    setShowRestoreModal(false);
    setShowResetModal(false);
    setIsWipingDatabase(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/campaigns/candidates/purge-pool`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to purge database');

      addToast('[SYSTEM] Candidate database pool successfully purged! Starting fresh.', 'success');
      
      // Perform local workspace reset too
      setCampaignName('');
      setTargetRole('');
      setSubjectTemplate('');
      setAiInstructions('Highlight our remote-first culture, flexible working hours, and state-of-the-art AI tooling.');
      setSelectedCandidateIds(new Set());
      setSelectAllMatching(false);
      setSearchText('');
      setSearchRole('');
      setMinScore(0);
      setMinExperience(0);
      setSelectedSkills([]);
      setPage(1);
      
      // Reload pool candidates (which should now be empty)
      await fetchPoolCandidates(true, 1);
    } catch (err) {
      console.error(err);
      addToast(`Reset failed: ${err.message}`, 'error');
    } finally {
      setIsWipingDatabase(false);
    }
  };

  const performWorkspaceReset = () => {
    setCampaignName('');
    setTargetRole('');
    setSubjectTemplate('');
    setAiInstructions('Highlight our remote-first culture, flexible working hours, and state-of-the-art AI tooling.');
    setSelectedCandidateIds(new Set());
    setSelectAllMatching(false);
    
    // Clear filters too so pool refreshes to full state
    setSearchText('');
    setSearchRole('');
    setMinScore(0);
    setMinExperience(0);
    setSelectedSkills([]);
    setSelectedStatuses([]);
    setPage(1);
    
    // Refresh database pool to full
    setTimeout(() => fetchPoolCandidates(true, 1), 50);
    
    addToast('Campaign parameters reset! Candidate pool preserved.', 'success');
  };

  const handleStartCampaign = () => {
    const isWorkspaceAlreadyFresh = 
      totalCandidates === 0 &&
      campaignName === '' &&
      targetRole === '' &&
      subjectTemplate === '' &&
      selectedCandidateIds.size === 0;

    if (isWorkspaceAlreadyFresh) {
      addToast('Workspace is already empty and fresh! Please import candidates to begin.', 'info');
      return;
    }
    setShowResetModal(true);
  };

  // Campaign Launching
  const handleLaunchCampaign = async () => {
    if (!campaignName) {
      addToast("Please specify a Campaign Name.", "warning");
      return;
    }
    if (!targetRole) {
      addToast("Please specify a Target Role.", "warning");
      return;
    }
    
    const selectedCount = selectAllMatching ? totalCandidates : selectedCandidateIds.size;
    if (selectedCount === 0) {
      addToast("Please select at least one candidate profile to launch.", "warning");
      return;
    }

    setLoading(true);

    try {
      let res;
      if (selectAllMatching) {
        // Launch filtered campaign (all matching current queries)
        res = await fetch(`${API_BASE_URL}/api/campaigns/bulk-launch-filtered`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            name: campaignName,
            role: targetRole,
            aiInstructions: subjectTemplate 
              ? `Subject line template: "${subjectTemplate}". ${aiInstructions}` 
              : aiInstructions,
            filters: {
              skills: selectedSkills.join(','),
              status: selectedStatuses.join(','),
              minScore: minScore > 0 ? (minScore / 100).toFixed(2) : undefined,
              minExperience: minExperience > 0 ? minExperience : undefined,
              role: searchRole || undefined,
              search: searchText || undefined
            }
          })
        });
      } else {
        // Launch campaign targeting only selected candidate IDs
        res = await fetch(`${API_BASE_URL}/api/campaigns/bulk-launch`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            name: campaignName,
            role: targetRole,
            candidateIds: Array.from(selectedCandidateIds),
            aiInstructions: subjectTemplate 
              ? `Subject line template: "${subjectTemplate}". ${aiInstructions}` 
              : aiInstructions
          })
        });
      }

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to launch campaign');

      addToast(`Campaign launched successfully targeting ${selectedCount} candidates!`, 'success');
      
      // Reset state
      setCampaignName('');
      setTargetRole('');
      setSubjectTemplate('');
      setSelectedCandidateIds(new Set());
      setSelectAllMatching(false);

      // Redirect to campaign tracking history page
      setTimeout(() => {
        navigate('/history');
      }, 2500);

    } catch (err) {
      console.error(err);
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const activePageAllSelected = candidates.length > 0 && candidates.every(c => selectedCandidateIds.has(c._id));

  // ==========================================
  // PANEL RENDER HELPERS (plain functions, not components)
  // Calling these as functions (renderX(bool)) instead of
  // JSX (<X isMin />) prevents React from unmounting inputs
  // on every keystroke, which fixes focus loss & scroll jumps.
  // ==========================================

  const renderFiltersPane = (isMin) => (
    <div 
      key="pane-filters"
      onClick={() => isMin && toggleMinimize('filters')}
      className={`glass-panel launch-pane filters-pane panel-scroll ${isMin ? 'minimized' : ''}`}
    >
      {isMin ? (
        <div className="pane-content-collapsed">
          <div className="minimized-label-group">
            <Filter className="minimized-icon" size={14} />
            <span className="minimized-title mono-text">
              FILTER_POOL
            </span>
          </div>
          <div className="minimized-actions-group">
            <span className="minimized-status mono-text">[MINIMIZED]</span>
            <button 
              onClick={(e) => { e.stopPropagation(); toggleMinimize('filters'); }}
              className="btn btn-secondary minimized-expand-btn"
            >
              <Maximize2 size={10} /> <span className="minimized-expand-btn-text">EXPAND()</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="pane-content-expanded">
          <header className="panel-header">
            <h3 className="mono-text" style={{ color: 'var(--accent-primary)', fontSize: '0.9rem', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Filter size={14} /> FILTER_POOL
            </h3>
            <button 
              onClick={(e) => { e.stopPropagation(); toggleMinimize('filters'); }} 
              className="btn btn-secondary" 
              style={{ padding: '0.25rem', borderRadius: '4px', border: 'none', background: 'none' }}
              title="Minimize panel"
            >
              <Minimize2 size={12} color="var(--text-secondary)" />
            </button>
          </header>

          <form onSubmit={handleSearchSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {/* Search query */}
            <div>
              <label>Candidate Name/Email</label>
              <div style={{ position: 'relative' }}>
                <input 
                  type="text" 
                  value={searchText}
                  onChange={e => setSearchText(e.target.value)}
                  placeholder="Type and hit Enter..."
                  style={{ paddingRight: '2rem', height: '38px', fontSize: '0.82rem' }}
                />
                <button type="submit" style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}>
                  <Search size={14} />
                </button>
              </div>
            </div>

            {/* Role filter */}
            <div>
              <label>Target Role Search</label>
              <input 
                type="text" 
                value={searchRole}
                onChange={e => setSearchRole(e.target.value)}
                placeholder="e.g. Frontend, Architect"
                style={{ height: '38px', fontSize: '0.82rem' }}
              />
            </div>
          </form>

          {/* Skill chip filter */}
          <div>
            <label>Skills Filters</label>
            <form onSubmit={handleAddCustomSkill} style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.6rem' }}>
              <input 
                type="text" 
                value={customSkill}
                onChange={e => setCustomSkill(e.target.value)}
                placeholder="Add skill..."
                style={{ height: '32px', padding: '0.4rem', fontSize: '0.78rem' }}
              />
              <button type="submit" className="btn btn-secondary" style={{ padding: '0 0.5rem', height: '32px' }}>
                <Plus size={14} />
              </button>
            </form>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', maxHeight: '110px', overflowY: 'auto', paddingRight: '4px' }}>
              {POPULAR_SKILLS.map(skill => {
                const isSelected = selectedSkills.includes(skill);
                return (
                  <button
                    key={skill}
                    onClick={() => handleToggleSkill(skill)}
                    style={{
                      border: 'none',
                      background: isSelected ? 'var(--accent-primary)' : 'rgba(255,255,255,0.05)',
                      color: isSelected ? '#000' : 'var(--text-primary)',
                      padding: '3px 8px',
                      borderRadius: '4px',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.72rem',
                      cursor: 'pointer',
                      transition: 'all 0.15s'
                    }}
                  >
                    {skill}
                  </button>
                );
              })}
            </div>

            {selectedSkills.length > 0 && (
              <div style={{ marginTop: '0.6rem', borderTop: '1px dashed rgba(255,255,255,0.05)', paddingTop: '0.6rem' }}>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>ACTIVE SKILLS:</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.2rem', marginTop: '0.3rem' }}>
                  {selectedSkills.map(skill => (
                    <span key={skill} className="filter-chip" style={{ margin: 0 }}>
                      {skill}
                      <button onClick={() => handleToggleSkill(skill)}><X size={10} /></button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Min Score slider */}
          <div>
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Min AI Confidence</span>
              <span className="mono-text" style={{ color: 'var(--accent-primary)', fontWeight: 'bold' }}>{minScore}%</span>
            </label>
            <input 
              type="range" 
              min="0" 
              max="100" 
              value={minScore} 
              onChange={e => setMinScore(parseInt(e.target.value))}
              className="score-slider"
            />
          </div>

          {/* Min Experience slider */}
          <div>
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Min Experience</span>
              <span className="mono-text" style={{ color: 'var(--accent-primary)', fontWeight: 'bold' }}>{minExperience === 0 ? 'Any' : `${minExperience}+ yrs`}</span>
            </label>
            <input 
              type="range" 
              min="0" 
              max="15" 
              value={minExperience} 
              onChange={e => setMinExperience(parseInt(e.target.value))}
              className="score-slider"
            />
          </div>

          {/* Reset Filters button */}
          <button 
            onClick={handleResetFilters} 
            className="btn btn-secondary" 
            style={{ width: '100%', fontSize: '0.75rem', marginTop: '0.5rem' }}
          >
            RESET_ALL_FILTERS()
          </button>
        </div>
      )}
    </div>
  );

  const renderPoolPane = (isMin) => (
    <div 
      key="pane-pool"
      onClick={() => isMin && toggleMinimize('pool')}
      className={`glass-panel launch-pane pool-pane ${isMin ? 'minimized' : ''}`}
    >
      {isMin ? (
        <div className="pane-content-collapsed">
          <div className="minimized-label-group">
            <Database className="minimized-icon" size={14} />
            <span className="minimized-title mono-text">
              POOL_CANDIDATES ({totalCandidates})
            </span>
          </div>
          <div className="minimized-actions-group">
            <span className="minimized-status mono-text">[MINIMIZED]</span>
            <button 
              onClick={(e) => { e.stopPropagation(); toggleMinimize('pool'); }}
              className="btn btn-secondary minimized-expand-btn"
            >
              <Maximize2 size={10} /> <span className="minimized-expand-btn-text">EXPAND()</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="pane-content-expanded">
          {/* Header counts & selection */}
          <div className="pool-header">
            <div>
              <h3 className="mono-text" style={{ margin: 0, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Database size={16} /> pool_candidates (<span className="selection-count">{totalCandidates}</span>)
                <button 
                  onClick={(e) => { e.stopPropagation(); toggleMinimize('pool'); }} 
                  className="btn btn-secondary" 
                  style={{ padding: '0.25rem', borderRadius: '4px', border: 'none', background: 'none', marginLeft: '0.5rem' }}
                  title="Minimize panel"
                >
                  <Minimize2 size={12} color="var(--text-secondary)" />
                </button>
              </h3>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                Searchable recruiting candidate index.
              </span>
            </div>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
              <button 
                onClick={() => setShowAddForm(!showAddForm)} 
                className="btn btn-secondary" 
                style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem', borderColor: showAddForm ? 'var(--danger-color)' : 'var(--accent-green)', color: showAddForm ? 'var(--danger-color)' : 'var(--accent-green)' }}
              >
                {showAddForm ? 'CANCEL' : '+ ADD CANDIDATE'}
              </button>
              
              {loading && (
                <span className="mono-text" style={{ fontSize: '0.75rem', color: 'var(--accent-primary)' }}>
                  REFRESHING_POOL...
                </span>
              )}
            </div>
          </div>

          {/* Collapsible Add Candidate Form */}
          {showAddForm && (
            <form onSubmit={handleSingleCandidateAdd} className="add-candidate-form" style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', marginBottom: '0.5rem' }}>
              <div className="mono-text" style={{ fontSize: '0.82rem', color: 'var(--accent-green)', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <UserPlus size={14} /> ADD_SINGLE_CANDIDATE_TO_POOL()
              </div>
              
              <div className="responsive-half-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.8rem' }}>
                <div>
                  <label style={{ fontSize: '0.72rem', marginBottom: '0.2rem' }}>First Name</label>
                  <input 
                    type="text" 
                    value={candFirstName}
                    onChange={e => setCandFirstName(e.target.value)}
                    placeholder="e.g. John"
                    maxLength={50}
                    style={{ height: '32px', padding: '0.4rem', fontSize: '0.8rem' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.72rem', marginBottom: '0.2rem' }}>Last Name</label>
                  <input 
                    type="text" 
                    value={candLastName}
                    onChange={e => setCandLastName(e.target.value)}
                    placeholder="e.g. Doe"
                    maxLength={50}
                    style={{ height: '32px', padding: '0.4rem', fontSize: '0.8rem' }}
                  />
                </div>
              </div>

              <div className="responsive-2-1-grid" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.8rem' }}>
                <div>
                  <label style={{ fontSize: '0.72rem', marginBottom: '0.2rem' }}>Email Address *</label>
                  <input 
                    type="email" 
                    value={candEmail}
                    onChange={e => setCandEmail(e.target.value)}
                    placeholder="e.g. john.doe@example.com"
                    maxLength={100}
                    style={{ height: '32px', padding: '0.4rem', fontSize: '0.8rem' }}
                    required
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.72rem', marginBottom: '0.2rem' }}>Experience Years</label>
                  <input 
                    type="number" 
                    value={candExp}
                    onChange={e => {
                      const val = e.target.value;
                      if (val === '') { setCandExp(''); return; }
                      const num = parseInt(val);
                      if (!isNaN(num)) {
                        if (num < 0) setCandExp('0');
                        else if (num > 50) setCandExp('50');
                        else setCandExp(String(num));
                      }
                    }}
                    placeholder="e.g. 5"
                    style={{ height: '32px', padding: '0.4rem', fontSize: '0.8rem' }}
                    min="0"
                    max="50"
                  />
                </div>
              </div>

              <div className="responsive-half-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.8rem' }}>
                <div>
                  <label style={{ fontSize: '0.72rem', marginBottom: '0.2rem' }}>Target Role Title</label>
                  <input 
                    type="text" 
                    value={candRole}
                    onChange={e => setCandRole(e.target.value)}
                    placeholder="e.g. Senior Frontend Developer"
                    maxLength={100}
                    style={{ height: '32px', padding: '0.4rem', fontSize: '0.8rem' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.72rem', marginBottom: '0.2rem' }}>Skills (comma-separated)</label>
                  <input 
                    type="text" 
                    value={candSkills}
                    onChange={e => setCandSkills(e.target.value)}
                    placeholder="e.g. React, TypeScript, Next.js"
                    maxLength={200}
                    style={{ height: '32px', padding: '0.4rem', fontSize: '0.8rem' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.72rem', marginBottom: '0.2rem' }}>Tags (comma-separated)</label>
                <input 
                  type="text" 
                  value={candTags}
                  onChange={e => setCandTags(e.target.value)}
                  placeholder="e.g. referral, urgent, star"
                  maxLength={200}
                  style={{ height: '32px', padding: '0.4rem', fontSize: '0.8rem' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '0.2rem' }}>
                <button 
                  type="button" 
                  onClick={() => setShowAddForm(false)} 
                  className="btn btn-secondary" 
                  style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}
                >
                  CANCEL
                </button>
                <button 
                  type="submit" 
                  className="btn btn-success" 
                  style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}
                >
                  <UserPlus size={12} /> ADD_TO_DATABASE_POOL
                </button>
              </div>
            </form>
          )}

          {/* Bulk Selection floating panel */}
          <div className="bulk-select-bar" style={{ margin: 0 }}>
            <div>
              <span className="selection-count">
                {selectAllMatching ? totalCandidates : selectedCandidateIds.size}
              </span>
              <span style={{ color: 'var(--text-secondary)' }}> candidates selected</span>
              {selectAllMatching && (
                <span style={{ color: 'var(--accent-primary)', fontSize: '0.75rem', marginLeft: '0.5rem' }}>
                  [Entire Filter Set Selected]
                </span>
              )}
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button 
                onClick={handleSelectPage} 
                className="btn btn-secondary" 
                style={{ padding: '0.35rem 0.6rem', fontSize: '0.7rem' }}
              >
                {activePageAllSelected ? 'DESELECT PAGE' : 'SELECT PAGE'}
              </button>
              
              {totalCandidates > limit && (
                <button 
                  onClick={handleSelectAllMatching} 
                  className="btn btn-secondary" 
                  style={{ padding: '0.35rem 0.6rem', fontSize: '0.7rem', color: 'var(--accent-primary)', borderColor: 'var(--accent-primary)' }}
                >
                  SELECT ALL ({totalCandidates})
                </button>
              )}

              {(selectedCandidateIds.size > 0 || selectAllMatching) && (
                <button 
                  onClick={handleClearSelection} 
                  className="btn btn-danger" 
                  style={{ padding: '0.35rem 0.6rem', fontSize: '0.7rem' }}
                >
                  CLEAR
                </button>
              )}
            </div>
          </div>

          {/* Table Container */}
          <div className="table-container-scroll">
            <table className="candidate-table">
              <thead>
                <tr>
                  <th style={{ width: '40px', paddingLeft: '0.75rem' }}>
                    <label style={{ margin: 0, cursor: 'pointer' }}>
                      <input 
                        type="checkbox" 
                        checked={activePageAllSelected}
                        onChange={handleSelectPage}
                        style={{ display: 'none' }}
                      />
                      {activePageAllSelected ? <CheckSquare size={14} color="var(--accent-primary)" /> : <Square size={14} color="var(--border-color)" />}
                    </label>
                  </th>
                  <th>Candidate</th>
                  <th>Target Role & Exp</th>
                  <th>Skills</th>
                  <th>AI Match</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {candidates.length > 0 ? (
                  candidates.map(c => {
                    const isSelected = selectedCandidateIds.has(c._id);
                    return (
                      <tr key={c._id} className={isSelected ? 'candidate-selected' : ''}>
                        <td style={{ paddingLeft: '0.75rem' }}>
                          <label style={{ margin: 0, cursor: 'pointer' }}>
                            <input 
                              type="checkbox" 
                              checked={isSelected}
                              onChange={() => handleToggleCandidate(c._id)}
                              style={{ display: 'none' }}
                            />
                            {isSelected ? <CheckSquare size={14} color="var(--accent-primary)" /> : <Square size={14} color="var(--border-color)" />}
                          </label>
                        </td>
                        <td>
                          <div className="candidate-name">{c.firstName} {c.lastName}</div>
                          <div className="candidate-email">{c.email}</div>
                        </td>
                        <td>
                          <div className="candidate-role">{c.role || 'Software Engineer'}</div>
                          <div className="candidate-exp">{c.experienceYears || c.metadata?.experienceYears || '2+'} yrs experience</div>
                        </td>
                        <td style={{ maxWidth: '240px' }}>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.15rem' }}>
                            {c.skills && c.skills.length > 0 ? (
                              c.skills.slice(0, 3).map(skill => (
                                <span key={skill} className="skill-badge" style={{ fontSize: '0.68rem', padding: '0.1rem 0.3rem', margin: 0 }}>
                                  {skill}
                                </span>
                              ))
                            ) : (
                              <span style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>—</span>
                            )}
                            {c.skills && c.skills.length > 3 && (
                              <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', alignSelf: 'center', marginLeft: '0.2rem' }}>
                                +{c.skills.length - 3}
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          {c.confidenceScore != null ? (
                            <div style={{ display: 'flex', alignItems: 'center' }}>
                              <span 
                                className={`glow-indicator-${c.confidenceScore > 0.8 ? 'green' : c.confidenceScore > 0.6 ? 'orange' : 'red'}`}
                                style={{
                                  display: 'inline-block',
                                  width: '6px',
                                  height: '6px',
                                  borderRadius: '50%',
                                  marginRight: '8px',
                                  backgroundColor: c.confidenceScore > 0.8 ? 'var(--accent-green)' : c.confidenceScore > 0.6 ? '#f59e0b' : '#ef4444'
                                }}
                              />
                              <span style={{
                                color: c.confidenceScore > 0.8 ? 'var(--accent-green)' : c.confidenceScore > 0.6 ? '#f59e0b' : '#ef4444',
                                fontWeight: 'bold',
                                fontFamily: 'var(--font-mono)',
                                fontSize: '0.85rem'
                              }}>
                                {Math.round(c.confidenceScore * 100)}
                              </span>
                            </div>
                          ) : (
                            <span style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>—</span>
                          )}
                        </td>
                        <td>
                          <StatusBadge status={c.status} />
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
                      <HelpCircle size={32} style={{ opacity: 0.2, marginBottom: '0.5rem' }} />
                      <div className="mono-text">No Candidates Found</div>
                      <p style={{ fontSize: '0.78rem', margin: '4px 0 0' }}>
                        Try clearing filters or click "POPULATE POOL" at the top to add 120 premium test candidates!
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="pagination">
            <span style={{ color: 'var(--text-secondary)' }}>
              Showing {candidates.length} of {totalCandidates} candidates
            </span>
            
            {totalPages > 1 && (
              <div className="pagination-buttons">
                <button 
                  onClick={() => setPage(p => Math.max(1, p - 1))} 
                  disabled={page === 1}
                  className="btn btn-secondary" 
                  style={{ padding: '0.35rem 0.75rem' }}
                >
                  <ChevronLeft size={14} /> PREV
                </button>
                <span style={{ alignSelf: 'center', margin: '0 0.5rem', color: 'var(--text-primary)' }}>
                  {page} / {totalPages}
                </span>
                <button 
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))} 
                  disabled={page === totalPages}
                  className="btn btn-secondary" 
                  style={{ padding: '0.35rem 0.75rem' }}
                >
                  NEXT <ChevronRight size={14} />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );

  const renderSetupPane = (isMin) => (
    <div 
      key="pane-setup"
      onClick={() => isMin && toggleMinimize('setup')}
      className={`glass-panel launch-pane setup-pane panel-scroll ${isMin ? 'minimized' : ''}`}
    >
      {isMin ? (
        <div className="pane-content-collapsed">
          <div className="minimized-label-group">
            <Rocket className="minimized-icon" size={14} />
            <span className="minimized-title mono-text">
              OUTREACH_SETUP {campaignName && `(${campaignName})`}
            </span>
          </div>
          <div className="minimized-actions-group">
            <span className="minimized-status mono-text">[MINIMIZED]</span>
            <button 
              onClick={(e) => { e.stopPropagation(); toggleMinimize('setup'); }}
              className="btn btn-secondary minimized-expand-btn"
            >
              <Maximize2 size={10} /> <span className="minimized-expand-btn-text">EXPAND()</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="pane-content-expanded">
          <header className="panel-header">
            <h3 className="mono-text" style={{ color: 'var(--accent-primary)', fontSize: '0.9rem', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Rocket size={14} /> OUTREACH_SETUP
            </h3>
            <button 
              onClick={(e) => { e.stopPropagation(); toggleMinimize('setup'); }} 
              className="btn btn-secondary" 
              style={{ padding: '0.25rem', borderRadius: '4px', border: 'none', background: 'none' }}
              title="Minimize panel"
            >
              <Minimize2 size={12} color="var(--text-secondary)" />
            </button>
          </header>

          {/* Child 1: Campaign Name Input (Div:nth-of-type(1)) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <label style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', display: 'block', fontWeight: '500', fontFamily: 'var(--font-mono)' }}>CAMPAIGN_NAME *</label>
            <input 
              type="text" 
              value={campaignName}
              onChange={e => setCampaignName(e.target.value)}
              placeholder="e.g. Q2 Frontend Engineering Outbound"
              maxLength={100}
              required
              style={{ height: '36px', fontSize: '0.8rem', padding: '0.4rem 0.6rem', border: '1px solid var(--border-color)', borderRadius: '6px', background: 'rgba(0,0,0,0.2)', color: 'var(--text-primary)' }}
            />
          </div>

          {/* Child 2: Target Role Title Input (Div:nth-of-type(2)) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <label style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', display: 'block', fontWeight: '500', fontFamily: 'var(--font-mono)' }}>TARGET_ROLE_ALIGNMENT *</label>
            <input 
              type="text" 
              value={targetRole}
              onChange={e => setTargetRole(e.target.value)}
              placeholder="e.g. Senior Frontend Developer"
              maxLength={100}
              required
              style={{ height: '36px', fontSize: '0.8rem', padding: '0.4rem 0.6rem', border: '1px solid var(--border-color)', borderRadius: '6px', background: 'rgba(0,0,0,0.2)', color: 'var(--text-primary)' }}
            />
          </div>

          {/* Child 3: Email Compose Box (Div:nth-of-type(3)) */}
          <div style={{
            border: '1px solid var(--border-color)',
            borderRadius: '8px',
            overflow: 'hidden',
            background: 'rgba(0,0,0,0.15)',
            display: 'flex',
            flexDirection: 'column',
            height: '100%'
          }}>
            {/* From field */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem',
              padding: '0.5rem 1rem',
              borderBottom: '1px solid var(--border-color)',
              fontSize: '0.78rem'
            }}>
              <span className="mono-text" style={{ color: 'var(--text-secondary)', minWidth: '45px' }}>From:</span>
              <span className="mono-text" style={{ color: 'var(--accent-primary)', fontSize: '0.75rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>ACME Recruiter Agent &lt;{user?.email || 'testingoptions31@gmail.com'}&gt;</span>
            </div>

            {/* To field */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem',
              padding: '0.5rem 1rem',
              borderBottom: '1px solid var(--border-color)',
              fontSize: '0.78rem'
            }}>
              <span className="mono-text" style={{ color: 'var(--text-secondary)', minWidth: '45px' }}>To:</span>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', fontStyle: 'italic' }}>
                {selectAllMatching ? totalCandidates : selectedCandidateIds.size} selected candidate{(selectAllMatching ? totalCandidates : selectedCandidateIds.size) !== 1 ? 's' : ''}
              </span>
            </div>

            {/* Subject field with Suggestions Dropdown */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem',
              padding: '0.3rem 1rem',
              borderBottom: '1px solid var(--border-color)',
              background: 'rgba(255,255,255,0.01)'
            }}>
              <span className="mono-text" style={{ color: 'var(--text-secondary)', minWidth: '45px', fontSize: '0.78rem' }}>Subj:</span>
              <input
                type="text"
                value={subjectTemplate}
                onChange={e => setSubjectTemplate(e.target.value)}
                placeholder="e.g. Exciting SWE opportunity at ACME Corp — matched on {{skills}}"
                maxLength={200}
                style={{
                  flex: 1, border: 'none', background: 'transparent',
                  color: 'var(--text-primary)', fontSize: '0.8rem',
                  fontFamily: 'var(--font-sans)', padding: '0.3rem 0',
                  outline: 'none'
                }}
              />
              <select
                onChange={e => {
                  if (e.target.value) {
                    const selected = OUTREACH_TEMPLATES[e.target.value];
                    setSubjectTemplate(selected.subject);
                    setAiInstructions(selected.instructions);
                    e.target.value = ''; // Reset select tag value
                  }
                }}
                style={{
                  background: 'var(--bg-color)',
                  color: 'var(--accent-primary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '4px',
                  fontSize: '0.68rem',
                  padding: '2px 6px',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-mono)',
                  outline: 'none',
                  maxHeight: '26px'
                }}
              >
                <option value="">🪄 TEMPLATES</option>
                <option value="tech">Tech & Skills</option>
                <option value="growth">Growth & Funding</option>
                <option value="direct">Direct & Casual</option>
              </select>
            </div>

            {/* Body / AI Instructions inside compose box */}
            <div style={{ padding: '0.6rem 1rem', display: 'flex', flexDirection: 'column', flex: 1 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.7rem', color: 'var(--text-secondary)', marginBottom: '0.4rem', fontFamily: 'var(--font-mono)' }}>
                AI OUTREACH INSTRUCTIONS
                <HelpCircle size={11} color="var(--text-secondary)" title="Custom recruiter parameters passed down to OpenAI for personalized drafting context." />
              </label>
              <textarea 
                value={aiInstructions}
                onChange={e => setAiInstructions(e.target.value)}
                placeholder="Tell AI how to frame the opportunity (remote benefits, funding details, key technologies to emphasize)..."
                maxLength={1000}
                style={{
                  flex: 1,
                  minHeight: '140px',
                  fontSize: '0.8rem',
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--text-primary)',
                  width: '100%',
                  resize: 'none',
                  outline: 'none',
                  fontFamily: 'var(--font-sans)',
                  lineHeight: '1.4'
                }}
              />
              <div className="mono-text" style={{ fontSize: '0.6rem', color: 'var(--text-secondary)', textAlign: 'right', marginTop: '0.2rem' }}>
                {aiInstructions.length} / 1000
              </div>
            </div>
          </div>

          {/* Child 4: Targeting Summary Panel (Div:nth-of-type(4)) */}
          <div style={{
            border: '1px dashed var(--border-color)',
            borderRadius: '6px',
            padding: '0.6rem 0.8rem',
            background: 'rgba(0,0,0,0.2)',
            fontSize: '0.75rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.3rem'
          }}>
            <div className="mono-text" style={{ color: 'var(--accent-primary)', fontWeight: 'bold', fontSize: '0.72rem' }}>
              LAUNCH_SPECIFICATIONS:
            </div>
            <div>
              <strong style={{ color: 'var(--text-primary)' }}>Target Volume: </strong>
              <span className="mono-text" style={{ color: 'var(--accent-green)' }}>
                {selectAllMatching ? totalCandidates : selectedCandidateIds.size} candidates
              </span>
            </div>
            <div>
              <strong style={{ color: 'var(--text-primary)' }}>Role Alignment: </strong>
              <span>{targetRole || 'Not specified'}</span>
            </div>
            <div>
              <strong style={{ color: 'var(--text-primary)' }}>Filtering Applied: </strong>
              <span style={{ color: 'var(--text-secondary)' }}>
                {selectedSkills.length > 0 ? `[Skills: ${selectedSkills.join(', ')}] ` : ''} 
                {minScore > 0 ? `[Score >= ${minScore}%] ` : ''}
                {minExperience > 0 ? `[Experience >= ${minExperience} yrs] ` : ''}
                {selectedSkills.length === 0 && minScore === 0 && minExperience === 0 ? 'None (Full Pool)' : ''}
              </span>
            </div>
          </div>

          {/* Large Neon Launch Button */}
          <button 
            onClick={handleLaunchCampaign} 
            className={`btn btn-primary ${(!loading && (selectAllMatching || selectedCandidateIds.size > 0) && campaignName && targetRole) ? 'btn-primary-pulse' : ''}`}
            style={{ 
              width: '100%', 
              height: '44px', 
              fontSize: '0.85rem',
              marginTop: '0.2rem',
              transition: 'all 0.3s ease'
            }}
            disabled={loading || (!selectAllMatching && selectedCandidateIds.size === 0) || !campaignName || !targetRole}
          >
            <Rocket size={14} /> 
            {loading ? ' EXECUTING_PIPELINE...' : ` LAUNCH_CAMPAIGN (${selectAllMatching ? totalCandidates : selectedCandidateIds.size})`}
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div 
      style={{ display: 'flex', flexDirection: 'column', gap: '1.8rem', padding: '1rem', minHeight: '100%', position: 'relative' }}
    >
      
      {/* Upper header action bar */}
      <div className="launch-header">
        <div>
          <h2 className="neon-text launch-title">
            <Rocket color="var(--accent-primary)" /> LAUNCH_BULK_AI_CAMPAIGN()
          </h2>
          <p className="mono-text launch-subtitle">
            Filter your candidate database, target roles, and launch personalized AI personal outreach emails.
          </p>
        </div>
        
        <div style={{ display: 'flex', gap: '0.8rem', alignItems: 'center' }}>
          <button 
            onClick={handleStartCampaign} 
            className="btn btn-primary" 
            style={{ fontSize: '0.8rem', padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '6px', border: '1px solid var(--accent-primary)', textTransform: 'uppercase' }}
            disabled={loading}
          >
            <Plus size={14} /> START_NEW_CAMPAIGN()
          </button>
          
          <button 
            onClick={handleImportDemoData} 
            className="btn btn-secondary" 
            style={{ fontSize: '0.8rem', padding: '0.5rem 1rem', borderColor: 'var(--accent-primary)' }}
            disabled={loading}
          >
            <Database size={14} color="var(--accent-primary)" /> POPULATE POOL (120 DEMO DATA)
          </button>
        </div>
      </div>

      {/* 1. Minimized Panels Container (Top Horizontal Tray) */}
      {numMinimized > 0 && (
        <div className="minimized-container" style={{ display: 'flex', gap: '1.5rem', width: '100%', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
          {minimizedPanels.filters && renderFiltersPane(true)}
          {minimizedPanels.pool && renderPoolPane(true)}
          {minimizedPanels.setup && renderSetupPane(true)}
        </div>
      )}

      {/* 2. Expanded Panels Container (Bottom Workspace Row) */}
      <div className="launch-flex-layout">
        {numExpanded > 0 ? (
          <>
            {!minimizedPanels.filters && renderFiltersPane(false)}
            {!minimizedPanels.pool && renderPoolPane(false)}
            {!minimizedPanels.setup && renderSetupPane(false)}
          </>
        ) : (
          <div className="glass-panel workspace-placeholder-panel" style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '4rem 2rem',
            textAlign: 'center',
            height: '400px',
            borderStyle: 'dashed',
            borderColor: 'var(--border-color)',
            background: 'rgba(20, 20, 25, 0.4)',
            backdropFilter: 'none',
            WebkitBackdropFilter: 'none'
          }}>
            <Sparkles size={40} color="var(--accent-primary)" style={{ marginBottom: '1.2rem', opacity: 0.6 }} />
            <h3 className="mono-text" style={{ color: 'var(--accent-primary)', margin: 0, fontSize: '1.1rem' }}>
              workspace_idle()
            </h3>
            <p className="mono-text" style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', marginTop: '0.5rem', maxWidth: '400px' }}>
              All configuration panels are currently folded. Click <strong style={{ color: 'var(--accent-primary)' }}>EXPAND()</strong> on any minimized panel in the top tray to restore your recruiter workspace.
            </p>
          </div>
        )}
      </div>

      {/* ⚠️ Campaign Reset Confirmation Warning Modal */}
      {showResetModal && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)'
        }}>
          <div className="glass-panel" style={{
            width: '520px',
            maxWidth: '92%',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.5rem',
            borderLeft: '4px solid var(--danger-color)',
            animation: 'modalSlideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
            padding: '2rem'
          }}>
            <div style={{ display: 'flex', gap: '0.8rem', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.8rem' }}>
              <AlertTriangle size={22} color="var(--danger-color)" />
              <h3 className="mono-text" style={{ color: 'var(--danger-color)', fontSize: '1rem', margin: 0 }}>
                START_NEW_CAMPAIGN_WORKSPACE()
              </h3>
            </div>

            <div className="mono-text" style={{ fontSize: '0.82rem', lineHeight: 1.6, color: 'var(--text-primary)' }}>
              Are you sure you want to start a new campaign?
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', marginTop: '0.5rem', marginBottom: '0.5rem' }}>
                ⚠️ This will reset your active workspace parameters and **clear your candidate pool to 0** (so you can import a fresh list as usual).
                <br />
                <br />
                This **will NOT** delete any data or candidate records from your other previous launched campaigns!
              </p>
            </div>

            <div style={{ display: 'flex', gap: '0.8rem', justifyContent: 'flex-end', borderTop: '1px solid var(--border-color)', paddingTop: '1.2rem', flexWrap: 'wrap' }}>
              <button 
                type="button" 
                onClick={() => setShowResetModal(false)} 
                className="btn btn-secondary"
                style={{ fontSize: '0.75rem', padding: '0.5rem 1rem' }}
                disabled={isWipingDatabase}
              >
                ABORT()
              </button>
              <button 
                type="button" 
                onClick={handleConfirmFreshStart} 
                className="btn btn-danger"
                style={{ fontSize: '0.75rem', padding: '0.5rem 1rem' }}
                disabled={isWipingDatabase}
              >
                {isWipingDatabase ? 'PURGING...' : '🧹 START_NEW_CAMPAIGN()'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 🔮 Active Session Restore or Fresh Start Choice Modal */}
      {showRestoreModal && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0, 0, 0, 0.82)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)'
        }}>
          <div className="glass-panel" style={{
            width: '500px',
            maxWidth: '92%',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.5rem',
            borderLeft: '4px solid var(--accent-primary)',
            animation: 'modalSlideUp 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
            padding: '2rem'
          }}>
            <div style={{ display: 'flex', gap: '0.8rem', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.8rem' }}>
              <Rocket size={22} color="var(--accent-primary)" />
              <h3 className="mono-text" style={{ color: 'var(--accent-primary)', fontSize: '1.05rem', margin: 0 }}>
                WELCOME_TO_CAMPAIGN_WORKSPACE
              </h3>
            </div>

            <div className="mono-text" style={{ fontSize: '0.82rem', lineHeight: 1.6, color: 'var(--text-primary)' }}>
              You have <strong style={{ color: 'var(--accent-primary)' }}>{totalCandidates} candidates</strong> in your previous pool.
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.76rem', marginTop: '0.5rem', marginBottom: '0.5rem' }}>
                Do you want to proceed or resume from there only, or start fresh?
                <br />
                <br />
                ⚠️ *Note: Starting fresh empties your unlaunched workspace pool so you can import new data from scratch, but it **will NOT** delete any data or candidate records from your other previous launched campaigns!*
              </p>
              <div style={{ background: 'rgba(255, 255, 255, 0.02)', border: '1px dashed var(--border-color)', padding: '0.8rem 1rem', borderRadius: '6px', marginTop: '1rem', color: 'var(--accent-green)', fontSize: '0.75rem' }}>
                👤 Previous session has {totalCandidates} candidates ready to launch.
              </div>
            </div>

            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', borderTop: '1px solid var(--border-color)', paddingTop: '1.2rem', flexWrap: 'wrap' }}>
              <button 
                type="button" 
                onClick={handleConfirmFreshStart} 
                className="btn btn-danger"
                style={{ fontSize: '0.76rem', padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                disabled={isWipingDatabase}
              >
                🧹 {isWipingDatabase ? 'PURGING...' : 'START_FRESH'}
              </button>
              <button 
                type="button" 
                onClick={() => setShowRestoreModal(false)} 
                className="btn btn-success"
                style={{ fontSize: '0.76rem', padding: '0.5rem 1.2rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                disabled={isWipingDatabase}
              >
                📂 PROCEED_AND_RESUME()
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
