import React, { useState, useEffect, useRef } from "react";
import {
  Bell,
  Menu,
  Home,
  FileText,
  Plus,
  UploadCloud,
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  MapPin,
  Clock,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  Bot,
  Search,
  Briefcase,
  Award,
  GraduationCap,
  Mail,
  Send,
  Mic,
  Settings,
  LogOut,
  Building2,
  TrendingUp,
  X,
  Download,
  Check,
  Play,
  Info,
  AlertCircle,
  Heart,
  User,
  MessageSquare,
  QrCode,
  Laptop,
  Bookmark,
  Lock,
  Eye,
  EyeOff,
  Phone,
  Code2,
  Share2,
  Volume2,
  VolumeX,
  MicOff
} from "lucide-react";

import { SUGGESTED_COURSES } from "./data/courses";
import { MOCK_TESTS } from "./data/mockTests";
import { JOB_CATEGORIES } from "./data/officialCompanies";
import OfficialCareersView from "./components/OfficialCareersView";
import CompareJobsModal from "./components/CompareJobsModal";
import JobDetailsModal from "./components/JobDetailsModal";
import MockInterviewModal from "./components/MockInterviewModal";
import PrepareRoleModal from "./components/PrepareRoleModal";
import CodingChallengeModal from "./components/CodingChallengeModal";
import PracticeStudio from "./components/PracticeStudio";
import { api, getAuthToken, setAuthToken } from "./utils/api";
import jobSaathiLogo from "./assets/JobSaathi.svg";
import {
  calculateMatchScore,
  generateTailoredSummary,
  getTailoredProjects,
  generateCoverLetter
} from "./utils/resumeTemplates";

const REGION_LANGUAGES = [
  { keys: ["kerala", "kochi", "cochin", "thiruvananthapuram", "trivandrum", "kozhikode", "thrissur", "kollam"], id: "Malayalam", label: "മലയാളം (Malayalam)", greet: "നമസ്കാരം! ഞാൻ നിങ്ങളുടെ JobSaathi AI ആണ്. ജോലികൾ, സ്കിൽസ്, അല്ലെങ്കിൽ റെസ്യൂമെ കുറിച്ച് ചോദിക്കൂ." },
  { keys: ["hyderabad", "telangana", "andhra", "visakhapatnam", "vijayawada", "warangal", "tirupati", "guntur"], id: "Telugu", label: "తెలుగు (Telugu)", greet: "నమస్కారం! నేను మీ JobSaathi AI ని. ఉద్యోగాలు, స్కిల్స్ లేదా రెజ్యూమ్ గురించి అడగండి." },
  { keys: ["tamil", "chennai", "coimbatore", "madurai", "salem", "trichy", "vellore"], id: "Tamil", label: "தமிழ் (Tamil)", greet: "வணக்கம்! நான் உங்கள் JobSaathi AI. வேலைகள், திறன்கள் அல்லது ரெஸ்யூம் பற்றி கேளுங்கள்." },
  { keys: ["karnataka", "bengaluru", "bangalore", "mysuru", "mysore", "mangalore", "hubli"], id: "Kannada", label: "ಕನ್ನಡ (Kannada)", greet: "ನಮಸ್ಕಾರ! ನಾನು ನಿಮ್ಮ JobSaathi AI. ಉದ್ಯೋಗಗಳು, ಕೌಶಲ್ಯಗಳು ಅಥವಾ ರೆಸ್ಯೂಮ್ ಬಗ್ಗೆ ಕೇಳಿ." },
  { keys: ["maharashtra", "mumbai", "pune", "nagpur", "nashik", "thane", "aurangabad"], id: "Marathi", label: "मराठी (Marathi)", greet: "नमस्कार! मी तुमचा JobSaathi AI आहे. नोकऱ्या, कौशल्ये किंवा रेझ्युमे बद्दल विचारा." },
  { keys: ["bengal", "kolkata", "howrah", "durgapur", "siliguri"], id: "Bengali", label: "বাংলা (Bengali)", greet: "নমস্কার! আমি আপনার JobSaathi AI। চাকরি, দক্ষতা বা রিজিউম সম্পর্কে জিজ্ঞাসা করুন।" },
  { keys: ["gujarat", "ahmedabad", "surat", "vadodara", "rajkot", "gandhinagar"], id: "Gujarati", label: "ગુજરાતી (Gujarati)", greet: "નમસ્તે! હું તમારો JobSaathi AI છું. નોકરીઓ, સ્કિલ્સ અથવા રેઝ્યૂમે વિશે પૂછો." },
  { keys: ["punjab", "chandigarh", "ludhiana", "amritsar", "jalandhar", "patiala"], id: "Punjabi", label: "ਪੰਜਾਬੀ (Punjabi)", greet: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ ਤੁਹਾਡਾ JobSaathi AI ਹਾਂ। ਨੌਕਰੀਆਂ, ਹੁਨਰ ਜਾਂ ਰੈਜ਼ਿਊਮੇ ਬਾਰੇ ਪੁੱਛੋ।" },
  { keys: ["odisha", "bhubaneswar", "cuttack", "rourkela", "puri"], id: "Odia", label: "ଓଡ଼ିଆ (Odia)", greet: "ନମସ୍କାର! ମୁଁ ଆପଣଙ୍କ JobSaathi AI। ଚାକିରି, ଦକ୍ଷତା କିମ୍ବା ରେଜ୍ୟୁମେ ବିଷୟରେ ପଚାରନ୍ତୁ।" },
  { keys: ["assam", "guwahati", "silchar", "dibrugarh"], id: "Assamese", label: "অসমীয়া (Assamese)", greet: "নমস্কাৰ! মই আপোনাৰ JobSaathi AI। চাকৰি, দক্ষতা বা ৰিজিউমৰ বিষয়ে সোধক।" }
];

const LANG_BCP47 = {
  Hindi: "hi-IN",
  English: "en-IN",
  Malayalam: "ml-IN",
  Telugu: "te-IN",
  Tamil: "ta-IN",
  Kannada: "kn-IN",
  Marathi: "mr-IN",
  Bengali: "bn-IN",
  Gujarati: "gu-IN",
  Punjabi: "pa-IN",
  Odia: "or-IN",
  Assamese: "as-IN"
};

function getLocalLanguageForLocation(location = "") {
  const loc = String(location || "").toLowerCase();
  return REGION_LANGUAGES.find(r => r.keys.some(k => loc.includes(k))) || null;
}

function getAiGreeting(lang, localLangObj) {
  if (lang === "English") {
    return "Hello! I am your JobSaathi AI. Ask me about live jobs, missing skills, or tailoring your resume.";
  }
  if (lang === "Hindi") {
    return "Namaste! Main aapka JobSaathi AI hoon. Apni skills add karein ya live career portals sync karke jobs explore karein.";
  }
  const match = localLangObj?.id === lang ? localLangObj : REGION_LANGUAGES.find(r => r.id === lang);
  return match ? match.greet : "Namaste! Main aapka JobSaathi AI hoon.";
}

// ---------------------------------------------------------
// Clean Empty Profile (Populated by real user & Neon Postgres)
// ---------------------------------------------------------
const DEFAULT_PROFILE = {
  name: "Guest User",
  email: "",
  phone: "",
  location: "",
  education: {
    degree: "",
    school: "",
    year: "",
    score: ""
  },
  skills: [],
  projects: [],
  experience: []
};

const INITIAL_APPLICATIONS = [];

export default function App() {
  // Screen routing
  const [screen, setScreen] = useState("home"); // home, records, add, saathi, board
  
  // App States (persisted in localStorage)
  const [profile, setProfile] = useState(() => {
    try {
      if (!getAuthToken()) return DEFAULT_PROFILE;
      const saved = localStorage.getItem("jobsaathi_profile");
      return saved ? JSON.parse(saved) : DEFAULT_PROFILE;
    } catch {
      return DEFAULT_PROFILE;
    }
  });
  const [jobs, setJobs] = useState(() => {
    try {
      const cached = localStorage.getItem("jobsaathi_cached_jobs");
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });
  const [applications, setApplications] = useState(() => {
    try {
      if (!getAuthToken()) return INITIAL_APPLICATIONS;
      const saved = localStorage.getItem("jobsaathi_apps");
      return saved ? JSON.parse(saved) : INITIAL_APPLICATIONS;
    } catch {
      return INITIAL_APPLICATIONS;
    }
  });
  
  // Selection States
  const [activeJob, setActiveJob] = useState(null); // Selected job for resume tailoring
  const [resumeSummary, setResumeSummary] = useState("");
  const [coverLetterText, setCoverLetterText] = useState("");
  const [isResumeCustomizing, setIsResumeCustomizing] = useState(false);
  const [resumeTab, setResumeTab] = useState("resume"); // resume or cover
  
  // Custom Scanner state
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanCompany, setScanCompany] = useState("");
  const [hasScannedOnce, setHasScannedOnce] = useState(false);
  
  // Notifications State
  const [notifications, setNotifications] = useState([]);
  const [activePush, setActivePush] = useState(null); // Floating Push Notification
  const [showNotificationsList, setShowNotificationsList] = useState(false);
  
  // Handoff confirmation modal
  const [handoffJob, setHandoffJob] = useState(null);
  const [showHandoffModal, setShowHandoffModal] = useState(false);
  const [copiedResumeBadge, setCopiedResumeBadge] = useState(false);
  
  // Add Application Wizard state
  const [addStep, setAddStep] = useState(1);
  const [newApp, setNewApp] = useState({ company: "", role: "", location: "", salary: "", status: "Applied", notes: "", link: "" });
  
  // Mock Interview Test States
  const [activeTestKey, setActiveTestKey] = useState(null); // 'TCS', 'Amazon', 'Deloitte', or null
  const [testQuestionIdx, setTestQuestionIdx] = useState(0);
  const [selectedAnswerIdx, setSelectedAnswerIdx] = useState(null);
  const [testExplanationVisible, setTestExplanationVisible] = useState(false);
  const [testCorrectCount, setTestCorrectCount] = useState(0);
  const [testSubmitted, setTestSubmitted] = useState(false);
  
  // Records state
  const [recordsFilter, setRecordsFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [homeSearch, setHomeSearch] = useState("");
  const [homeSubTab, setHomeSubTab] = useState("Home");
  const [jobTypeFilter, setJobTypeFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All Categories");
  const [savedJobIds, setSavedJobIds] = useState(() => {
    try {
      const saved = localStorage.getItem("jobsaathi_saved");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [compareJobIds, setCompareJobIds] = useState([]);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [prepareJob, setPrepareJob] = useState(null);
  const [showMockInterview, setShowMockInterview] = useState(false);
  const [mockInterviewJob, setMockInterviewJob] = useState(null);
  const [showCodingModal, setShowCodingModal] = useState(false);
  const [showPracticeStudio, setShowPracticeStudio] = useState(false);
  const [showAllJobs, setShowAllJobs] = useState(false);
  const [jobStats, setJobStats] = useState(() => {
    try {
      const cached = localStorage.getItem("jobsaathi_cached_stats");
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [jobsLoading, setJobsLoading] = useState(() => {
    try {
      return !localStorage.getItem("jobsaathi_cached_jobs");
    } catch {
      return true;
    }
  });
  const [jobsError, setJobsError] = useState("");
  const [detailsJob, setDetailsJob] = useState(null);
  const [workModeFilter, setWorkModeFilter] = useState("All");
  const [sortBy, setSortBy] = useState("latest");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [resumeUploading, setResumeUploading] = useState(false);
  const [resumeStatusMsg, setResumeStatusMsg] = useState("");
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState(null);
  const [isStandaloneApp, setIsStandaloneApp] = useState(() => {
    if (typeof window === "undefined") return false;
    return (
      window.matchMedia?.("(display-mode: standalone)")?.matches ||
      window.navigator?.standalone === true ||
      Boolean(window.Capacitor?.isNativePlatform?.())
    );
  });

  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredInstallPrompt(e);
    };
    const onInstalled = () => {
      setDeferredInstallPrompt(null);
      setIsStandaloneApp(true);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const handleInstallPwa = async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const { outcome } = await deferredInstallPrompt.userChoice.catch(() => ({ outcome: "dismissed" }));
      if (outcome === "accepted") {
        setDeferredInstallPrompt(null);
        setIsStandaloneApp(true);
      }
      return;
    }
    const ua = navigator.userAgent || "";
    const isIos =
      /iphone|ipad|ipod/i.test(ua) ||
      (/macintosh/i.test(ua) && (navigator.maxTouchPoints || 0) > 1);
    if (isIos) {
      setActivePush({
        id: Date.now(),
        title: "Install JobSaathi on iPhone / iPad",
        body: "iOS par .apk install nahi hota. Safari me niche Share icon (□↑) dabakar 'Add to Home Screen' -> 'Add' par tap karein.",
        time: "Just now"
      });
      return;
    }
    const link = document.createElement("a");
    link.href = "/JobSaathi.apk";
    link.download = "JobSaathi.apk";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setActivePush({
      id: Date.now(),
      title: "Downloading JobSaathi.apk",
      body: "Android APK download shuru ho gaya hai. Download complete hone par tap karke install karein.",
      time: "Just now"
    });
  };

  useEffect(() => {
    try {
      localStorage.setItem("jobsaathi_profile", JSON.stringify(profile));
      localStorage.setItem("jobsaathi_apps", JSON.stringify(applications));
      localStorage.setItem("jobsaathi_saved", JSON.stringify(savedJobIds));
    } catch {
      // ignore storage quota errors
    }
  }, [profile, applications, savedJobIds]);

  // Auth (Login / Registration) & Location states
  const [authScreen, setAuthScreen] = useState(null); // null, "login", "register", "forgot"
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authInfo, setAuthInfo] = useState("");
  const [resetStep, setResetStep] = useState("request"); // "request" | "confirm"
  const [resetCode, setResetCode] = useState("");
  const [verifyCode, setVerifyCode] = useState("");
  const [phoneOtpStep, setPhoneOtpStep] = useState("request"); // "request" | "verify"
  const [phoneOtpCode, setPhoneOtpCode] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(() => Boolean(getAuthToken()));
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [locationInput, setLocationInput] = useState("");
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [locationStatus, setLocationStatus] = useState("");
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [settingsForm, setSettingsForm] = useState({
    name: "",
    email: "",
    phone: "",
    location: "",
    degree: "",
    school: "",
    year: "",
    score: ""
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [authForm, setAuthForm] = useState({
    name: "",
    email: "",
    phone: "",
    location: "",
    password: "",
    confirmPassword: "",
    agree: true
  });

  const fetchLiveJobs = async () => {
    setJobsLoading(true);
    setJobsError("");
    try {
      const effectiveType =
        homeSubTab === "Internships"
          ? "Internship"
          : jobTypeFilter === "Part Time"
          ? "Internship"
          : jobTypeFilter === "All" || jobTypeFilter === "Remote" || jobTypeFilter === "Fresher"
          ? ""
          : jobTypeFilter;
      const effectiveWorkMode =
        workModeFilter !== "All"
          ? workModeFilter
          : jobTypeFilter === "Remote"
          ? "Remote"
          : "";
      const res = await api.searchJobs({
        q: homeSearch.trim(),
        category: categoryFilter === "All Categories" ? "" : categoryFilter,
        workMode: effectiveWorkMode,
        jobType: effectiveType,
        experience: jobTypeFilter === "Fresher" ? "Fresher" : "",
        verified: verifiedOnly ? "true" : "",
        sort: sortBy,
        limit: 40
      });
      if (Array.isArray(res?.jobs)) {
        const mapped = res.jobs.map(j => ({ ...j, postedAgo: j.postedDate || "Live" }));
        setJobs(mapped);
        if (!homeSearch.trim() && categoryFilter === "All Categories" && jobTypeFilter === "All" && workModeFilter === "All" && !verifiedOnly) {
          try { localStorage.setItem("jobsaathi_cached_jobs", JSON.stringify(mapped.slice(0, 20))); } catch {}
        }
      }
    } catch (err) {
      setJobsError(err.message || "Could not load live jobs.");
    } finally {
      setJobsLoading(false);
    }
  };

  const fetchJobStats = () => {
    api.getJobStats()
      .then((s) => {
        if (s && typeof s.totalActiveJobs === "number") {
          setJobStats(s);
          try { localStorage.setItem("jobsaathi_cached_stats", JSON.stringify(s)); } catch {}
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    window.Capacitor?.Plugins?.SplashScreen?.hide?.().catch?.(() => {});
    fetchJobStats();

    try {
      const urlParams = new URLSearchParams(window.location.search);
      const oauthToken = urlParams.get("oauthToken");
      const oauthErr = urlParams.get("authError");
      if (oauthToken) {
        setAuthToken(oauthToken);
        setIsLoggedIn(true);
        setScreen("board");
        window.history.replaceState({}, "", window.location.pathname);
      } else if (oauthErr) {
        setAuthError(oauthErr);
        setAuthScreen("login");
        window.history.replaceState({}, "", window.location.pathname);
      }
    } catch {
      // ignore URL parsing errors
    }

    const token = getAuthToken();
    if (!token) return;
    api.me()
      .then((res) => {
        if (res?.user) {
          setProfile(prev => ({
            ...prev,
            ...res.user,
            skills: Array.isArray(res.user.skills) && res.user.skills.length ? res.user.skills : prev.skills
          }));
          if (Array.isArray(res.applications) && res.applications.length) {
            setApplications(res.applications);
          }
          if (Array.isArray(res.savedJobIds)) {
            setSavedJobIds(res.savedJobIds);
          }
          setIsLoggedIn(true);
        }
      })
      .catch((err) => {
        const msg = String(err?.message || "");
        if (msg.includes("Unauthorized") || msg.includes("User not found") || msg.includes("401") || msg.includes("404")) {
          setAuthToken("");
          setIsLoggedIn(false);
          setProfile(DEFAULT_PROFILE);
          setApplications(INITIAL_APPLICATIONS);
          setSavedJobIds([]);
          try {
            localStorage.removeItem("jobsaathi_profile");
            localStorage.removeItem("jobsaathi_apps");
            localStorage.removeItem("jobsaathi_saved");
          } catch {}
        }
      });
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLiveJobs();
    }, homeSearch.trim() ? 250 : 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [homeSearch, categoryFilter, jobTypeFilter, workModeFilter, sortBy, verifiedOnly, homeSubTab]);

  // Auto-detect live location on first visit if user hasn't manually set one
  const detectLiveCityState = async () => {
    const tryIpFallback = async () => {
      try {
        const ipRes = await fetch("https://ipapi.co/json/");
        const ipData = await ipRes.json();
        const detected = [ipData.city, ipData.region].filter(Boolean).join(", ");
        return detected || "";
      } catch {
        return "";
      }
    };

    if (typeof navigator !== "undefined" && navigator.geolocation) {
      return new Promise((resolve) => {
        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            try {
              const { latitude, longitude } = pos.coords;
              const res = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`);
              const data = await res.json();
              const city = data.city || data.locality || "";
              const state = data.principalSubdivision || "";
              const detected = [city, state].filter(Boolean).join(", ");
              resolve(detected || (await tryIpFallback()));
            } catch {
              resolve(await tryIpFallback());
            }
          },
          async () => {
            resolve(await tryIpFallback());
          },
          { timeout: 6000 }
        );
      });
    }
    return tryIpFallback();
  };

  useEffect(() => {
    let cancelled = false;
    const manuallySet = localStorage.getItem("jobsaathi_location_set");
    if (manuallySet) return;
    detectLiveCityState().then((detected) => {
      if (!cancelled && detected) {
        setProfile(prev => ({ ...prev, location: detected }));
      }
    });
    return () => { cancelled = true; };
  }, []);
  
  // Saathi AI state (Location-aware regional language + universal Hindi & English)
  const detectedLocalLang = getLocalLanguageForLocation(profile.location);
  const [chatLang, setChatLang] = useState(() => detectedLocalLang?.id || "Hindi");
  const [chatLangManual, setChatLangManual] = useState(false);
  const [chatMessages, setChatMessages] = useState(() => [
    { id: 1, sender: "ai", text: getAiGreeting(detectedLocalLang?.id || "Hindi", detectedLocalLang) }
  ]);
  const [chatInput, setChatInput] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState(null);
  const recognitionRef = useRef(null);
  const utteranceRef = useRef(null);

  useEffect(() => {
    if (screen !== "saathi" && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
    }
  }, [screen]);

  const speakText = (text, msgId = null) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setActivePush({ id: Date.now(), title: "TTS Unavailable", body: "Text-to-Speech is not supported on this browser.", time: "Just now" });
      return;
    }
    const synth = window.speechSynthesis;
    if (speakingMsgId && speakingMsgId === msgId) {
      synth.cancel();
      setSpeakingMsgId(null);
      return;
    }
    synth.cancel();
    setSpeakingMsgId(msgId);

    const startSpeak = () => {
      const cleanText = String(text || "").replace(/[*_`#]/g, "").trim();
      if (!cleanText) {
        setSpeakingMsgId(null);
        return;
      }
      const utter = new SpeechSynthesisUtterance(cleanText);
      const targetLang = LANG_BCP47[chatLang] || "en-IN";
      const prefix = targetLang.split("-")[0].toLowerCase();
      const voices = synth.getVoices();
      const matchedVoice =
        voices.find(v => v.lang?.toLowerCase() === targetLang.toLowerCase()) ||
        voices.find(v => v.lang?.toLowerCase().startsWith(prefix)) ||
        voices.find(v => v.lang?.toLowerCase().startsWith("en-in")) ||
        voices.find(v => v.lang?.toLowerCase().startsWith("en")) ||
        voices[0];
      if (matchedVoice) {
        utter.voice = matchedVoice;
        utter.lang = matchedVoice.lang;
      } else {
        utter.lang = targetLang;
      }
      utter.volume = 1;
      utter.rate = 1;
      utter.pitch = 1;
      utter.onend = () => {
        setSpeakingMsgId(null);
        setAutoSpeak(false);
      };
      utter.onerror = () => {
        setSpeakingMsgId(null);
        setAutoSpeak(false);
      };
      utteranceRef.current = utter;
      synth.resume();
      synth.speak(utter);
    };

    // Delay slightly after cancel() to avoid Chromium speechSynthesis silent-drop bug
    setTimeout(startSpeak, 80);
  };

  const toggleSpeechToText = async () => {
    if (typeof window === "undefined") return;
    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      setAutoSpeak(false);
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        setSpeakingMsgId(null);
      }
      return;
    }

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setActivePush({
        id: Date.now(),
        title: "Voice Input Unavailable",
        body: "Speech-to-Text works in Google Chrome, Edge, and Android.",
        time: "Just now"
      });
      return;
    }

    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach(t => t.stop());
      } catch {
        setActivePush({
          id: Date.now(),
          title: "Microphone Permission Needed",
          body: "Please allow microphone access in your browser/phone settings to use voice input.",
          time: "Just now"
        });
        return;
      }
    }

    try {
      let capturedSpeech = false;
      const rec = new SpeechRec();
      rec.lang = LANG_BCP47[chatLang] || "en-IN";
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const transcript = Array.from(event.results)
          .map(r => r[0]?.transcript || "")
          .join(" ")
          .trim();
        if (transcript) {
          capturedSpeech = true;
          setChatInput(transcript);
        }
      };
      rec.onerror = (ev) => {
        setIsListening(false);
        setAutoSpeak(false);
        const errCode = ev?.error || "";
        if (errCode === "aborted" || errCode === "no-speech") return;
        const msg =
          errCode === "not-allowed" || errCode === "service-not-allowed"
            ? "Microphone permission denied. Please allow mic access."
            : errCode === "network"
            ? "Voice recognition service is blocked in this browser (Brave blocks Google speech servers; use Google Chrome or Edge)."
            : `Voice input error: ${errCode || "unavailable"}`;
        setActivePush({ id: Date.now(), title: "Voice Input Notice", body: msg, time: "Just now" });
      };
      rec.onend = () => {
        setIsListening(false);
        if (!capturedSpeech) {
          setAutoSpeak(false);
        }
      };
      recognitionRef.current = rec;
      setIsListening(true);
      setAutoSpeak(true);
      rec.start();
    } catch {
      setIsListening(false);
      setAutoSpeak(false);
      setActivePush({
        id: Date.now(),
        title: "Voice Input Failed",
        body: "Could not start speech recognition on this device.",
        time: "Just now"
      });
    }
  };

  useEffect(() => {
    if (!chatLangManual && detectedLocalLang && chatLang !== detectedLocalLang.id) {
      setChatLang(detectedLocalLang.id);
      setChatMessages([{ id: 1, sender: "ai", text: getAiGreeting(detectedLocalLang.id, detectedLocalLang) }]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.location]);

  const handleSelectChatLang = (nextLang) => {
    setChatLang(nextLang);
    setChatLangManual(true);
    setChatMessages(prev =>
      prev.map(m => (m.id === 1 ? { ...m, text: getAiGreeting(nextLang, detectedLocalLang) } : m))
    );
  };

  // Print Preview state
  const [isPrintLayoutActive, setIsPrintLayoutActive] = useState(false);

  // Recalculate match scores whenever profile skills change
  const computedJobs = jobs.map(job => {
    const score = calculateMatchScore(profile.skills, job.jd.skills);
    const profileSkillsLower = profile.skills.map(s => s.toLowerCase());
    const missing = job.jd.skills.filter(js => !profileSkillsLower.includes(js.toLowerCase()));
    const matching = job.jd.skills.filter(js => profileSkillsLower.includes(js.toLowerCase()));
    
    return {
      ...job,
      matchScore: score,
      missingSkills: missing,
      matchingSkills: matching
    };
  }).sort((a, b) => b.matchScore - a.matchScore);

  // Compute average match score across jobs
  const averageMatchScore = computedJobs.length > 0
    ? Math.round(computedJobs.reduce((acc, job) => acc + job.matchScore, 0) / computedJobs.length)
    : 0;

  // Dynamically compute top missing skills & projected match rate for AI Insight
  const missingSkillCounts = {};
  computedJobs.forEach(job => {
    job.missingSkills.forEach(skill => {
      missingSkillCounts[skill] = (missingSkillCounts[skill] || 0) + 1;
    });
  });
  const topMissingSkills = Object.entries(missingSkillCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([skill]) => skill);

  const projectedMatchScore = topMissingSkills.length > 0
    ? Math.round(
        jobs.reduce(
          (acc, job) => acc + calculateMatchScore([...profile.skills, ...topMissingSkills], job.jd.skills),
          0
        ) / jobs.length
      )
    : averageMatchScore;

  // Simulate notification timeout
  useEffect(() => {
    if (activePush) {
      const timer = setTimeout(() => {
        setActivePush(null);
      }, 7000);
      return () => clearTimeout(timer);
    }
  }, [activePush]);

  // Live Multi-Provider Job Sync -> Neon Postgres
  const triggerScan = async () => {
    setIsScanning(true);
    setScanProgress(25);
    setScanCompany("All Live Providers");
    try {
      const syncRes = await api.syncAtsJobs();
      setScanProgress(75);
      await fetchLiveJobs();
      fetchJobStats();
      setScanProgress(100);
      setHasScannedOnce(true);
      const totalSynced = Array.isArray(syncRes?.results)
        ? syncRes.results.reduce((acc, r) => acc + (r.jobsUpserted || 0), 0)
        : (syncRes?.jobsSynced || 0);
      const alertNotif = {
        id: Date.now(),
        title: "Live Job Sync Complete",
        body: `Synchronized ${totalSynced} live job postings into Neon PostgreSQL.`,
        time: "Just now",
        read: false
      };
      setNotifications(prevNotifs => [alertNotif, ...prevNotifs]);
      setActivePush(alertNotif);
    } catch (err) {
      const alertNotif = {
        id: Date.now(),
        title: "Job Sync Notice",
        body: err.message || "Could not reach backend job sync endpoint.",
        time: "Just now",
        read: false
      };
      setActivePush(alertNotif);
    } finally {
      setIsScanning(false);
    }
  };

  // Profile Skills Manager (persists to Neon when logged in)
  const addProfileSkill = (skill) => {
    const trimmed = skill.trim();
    if (!trimmed) return;
    if (!profile.skills.some(s => s.toLowerCase() === trimmed.toLowerCase())) {
      const nextSkills = [...profile.skills, trimmed];
      setProfile(prev => ({
        ...prev,
        skills: nextSkills
      }));
      if (getAuthToken()) {
        api.updateProfile({ skills: nextSkills }).catch(() => {});
      }
    }
  };

  const removeProfileSkill = (skill) => {
    const nextSkills = profile.skills.filter(s => s !== skill);
    setProfile(prev => ({
      ...prev,
      skills: nextSkills
    }));
    if (getAuthToken()) {
      api.updateProfile({ skills: nextSkills }).catch(() => {});
    }
  };

  // Require real user login for interactive features (tests, practice, mock interview, compiler, apply, resume)
  const requireAuth = (onAuthed, reason = "Please login or create a free account to continue.") => {
    if (!isLoggedIn) {
      setAuthError("");
      setAuthInfo(reason);
      setAuthScreen("login");
      return false;
    }
    if (typeof onAuthed === "function") onAuthed();
    return true;
  };

  const startMockTest = (testKey) => {
    requireAuth(() => {
      setActiveTestKey(testKey);
      setTestQuestionIdx(0);
      setSelectedAnswerIdx(null);
      setTestExplanationVisible(false);
      setTestCorrectCount(0);
      setTestSubmitted(false);
    }, "Login or create a free account to solve mock tests and earn badges.");
  };

  const handleSignOut = () => {
    setAuthToken("");
    setIsLoggedIn(false);
    setProfile(DEFAULT_PROFILE);
    setApplications(INITIAL_APPLICATIONS);
    setSavedJobIds([]);
    try {
      localStorage.removeItem("jobsaathi_profile");
      localStorage.removeItem("jobsaathi_apps");
      localStorage.removeItem("jobsaathi_saved");
    } catch {
      // ignore
    }
    setActivePush({ id: Date.now(), title: "Signed out", body: "You are now browsing in Guest mode.", time: "Just now" });
  };

  // Open resume builder for specific job
  const handleOpenResumeBuilder = (job) => {
    requireAuth(() => {
      setActiveJob(job);
      setResumeSummary(generateTailoredSummary(profile, job));
      setCoverLetterText(generateCoverLetter(profile, job).fullText);
      setIsResumeCustomizing(true);
      setResumeTab("resume");
    }, "Login or create a free account to tailor and download your resume.");
  };

  // Handle PDF/Resume printing layout
  const handleDownloadPDF = () => {
    // Set printing state
    setIsPrintLayoutActive(true);
    // Simulating immediate download trigger
    setTimeout(() => {
      window.print();
      setIsPrintLayoutActive(false);
      
      // Add a visual confirmation toast
      setCopiedResumeBadge(true);
      setTimeout(() => setCopiedResumeBadge(false), 3000);
      
      // Auto-save this job to "Saved" list if not already present
      if (activeJob) {
        const alreadyApplied = applications.some(
          app => app.company.toLowerCase() === activeJob.company.toLowerCase() && app.role.toLowerCase() === activeJob.role.toLowerCase()
        );
        if (!alreadyApplied) {
          const newAppLog = {
            id: Date.now(),
            company: activeJob.company,
            role: activeJob.role,
            status: "Saved",
            date: "Today",
            salary: activeJob.salary,
            link: activeJob.careerUrl
          };
          setApplications(prev => [newAppLog, ...prev]);
        }
      }
    }, 500);
  };

  // Trigger External career page handoff modal
  const triggerHandoff = (job) => {
    setHandoffJob(job);
    setShowHandoffModal(true);
    
    // Auto-download resume simulated trigger
    const matchingApp = applications.find(
      app => app.company.toLowerCase() === job.company.toLowerCase() && app.role.toLowerCase() === job.role.toLowerCase()
    );
    if (!matchingApp) {
      // Log it automatically as "Saved"
      const newAppLog = {
        id: Date.now(),
        company: job.company,
        role: job.role,
        status: "Saved",
        date: "Today",
        salary: job.salary,
        link: job.careerUrl
      };
      setApplications(prev => [newAppLog, ...prev]);
    }
  };

  // Submit manual app tracking form (persists to Neon when logged in)
  const handleSaveManualRecord = async (e) => {
    e.preventDefault();
    if (!newApp.company || !newApp.role) return;
    
    const payload = {
      company: newApp.company,
      role: newApp.role,
      status: newApp.status,
      date: "Today",
      salary: newApp.salary || "Not Specified",
      link: newApp.link || "",
      notes: newApp.notes || ""
    };

    let created = { id: Date.now(), ...payload };
    if (getAuthToken()) {
      try {
        const res = await api.createApplication(payload);
        if (res?.application) created = res.application;
      } catch {
        // fallback to local
      }
    }
    
    setApplications([created, ...applications]);
    setNewApp({ company: "", role: "", location: "", salary: "", status: "Applied", notes: "", link: "" });
    setAddStep(1);
    setScreen("records");
  };

  // Chat message submit handler (respects selected AI chat language)
  const handleSendChatMessage = async (textToSend = null) => {
    const query = textToSend || chatInput;
    if (!query.trim()) return;
    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
    }

    const userMsg = { id: Date.now(), sender: "user", text: query };
    setChatMessages(prev => [...prev, userMsg]);
    setChatInput("");

    // Try live backend AI endpoint first with selected language
    try {
      const profileSummary = `Name: ${profile.name}, Location: ${profile.location}, Skills: ${profile.skills.join(", ")}`;
      const aiRes = await api.aiChat(query, profileSummary, chatLang);
      if (aiRes?.mode === "openai" && aiRes?.reply) {
        const replyId = Date.now() + 1;
        setChatMessages(prev => [...prev, { id: replyId, sender: "ai", text: aiRes.reply }]);
        if (autoSpeak) speakText(aiRes.reply, replyId);
        return;
      }
    } catch {
      // Fall back to local smart assistant
    }

    const qLower = query.toLowerCase();
    const isEn = chatLang === "English";
    const isLocalNonHiEn = chatLang !== "Hindi" && chatLang !== "English";
    const localPrefix = isLocalNonHiEn ? `[${chatLang}] ` : "";
    let aiText = isEn
      ? "I can help you explore live jobs, check your skill gaps, or tailor your resume. Try asking about jobs, skills, or resume!"
      : `${localPrefix}Aap live jobs, skill gaps, ya custom resume ke baare mein pooch sakte hain.`;
    let hasAction = false;
    let jobToLink = null;

    if (qLower.includes("tcs") || qLower.includes("fresher") || qLower.includes("job")) {
      const matchJob = computedJobs[0];
      if (matchJob) {
        aiText = isEn
          ? `${matchJob.company} — ${matchJob.role} (${matchJob.location}) is open with a ${matchJob.matchScore}% skill match.`
          : `${localPrefix}${matchJob.company} — ${matchJob.role} (${matchJob.location}) open hai (${matchJob.matchScore}% skill match).`;
        hasAction = true;
        jobToLink = matchJob;
      }
    } else if (qLower.includes("skill") || qLower.includes("gap") || qLower.includes("missing")) {
      const missingSkills = Array.from(new Set(computedJobs.flatMap(j => j.missingSkills)));
      if (missingSkills.length > 0) {
        aiText = isEn
          ? `Key skills to add for higher match scores: ${missingSkills.slice(0, 3).join(", ")}.`
          : `${localPrefix}Match score badhane ke liye ye skills add karein: ${missingSkills.slice(0, 3).join(", ")}.`;
      } else {
        aiText = isEn
          ? "Your skills match the current job requirements well!"
          : `${localPrefix}Aapki skills current jobs ke hisab se strong hain!`;
      }
    } else if (qLower.includes("scan") || qLower.includes("check") || qLower.includes("verify")) {
      aiText = isEn
        ? "Syncing live career portals now. Please wait a moment..."
        : `${localPrefix}Live career portals sync ho rahe hain...`;
      triggerScan();
    } else if (qLower.includes("resume") || qLower.includes("cv")) {
      const topJob = computedJobs[0];
      if (topJob) {
        aiText = isEn
          ? `Tailored resume ready for ${topJob.company} - ${topJob.role}. Click below to customize and download.`
          : `${localPrefix}${topJob.company} - ${topJob.role} ke liye tailored resume ready hai. Niche button par tap karein.`;
        hasAction = true;
        jobToLink = topJob;
      }
    }

    const replyId = Date.now() + 1;
    setChatMessages(prev => [...prev, {
      id: replyId,
      sender: "ai",
      text: aiText,
      action: hasAction,
      jobLink: jobToLink
    }]);
    if (autoSpeak) speakText(aiText, replyId);
  };

  return (
    <div style={{ minHeight: "100vh", width: "100%", display: "flex", justifyContent: "center", background: "#CBD2DE", fontFamily: "var(--font-body)", WebkitFontSmoothing: "antialiased" }}>
      
      {/* ---------------------------------------------------------
          PRINT RESUME TARGET CONTAINER (HIDDEN IN STANDARD UI)
          --------------------------------------------------------- */}
      {isPrintLayoutActive && activeJob && (
        <div className="print-only-container ats-resume-print" style={{ display: "block", background: "white", padding: "15mm" }}>
          <h1 style={{ fontSize: "22px", textAlign: "center", fontWeight: "bold", borderBottom: "1.5px solid #111", paddingBottom: "4px" }}>
            {profile.name}
          </h1>
          <p style={{ textAlign: "center", fontSize: "12px", margin: "4px 0 12px" }}>
            {profile.email} | {profile.phone} | {profile.location}
          </p>
          
          <h2 style={{ fontSize: "14px", fontWeight: "bold", borderBottom: "1px solid #444", marginTop: "14px", paddingBottom: "2px" }}>
            PROFESSIONAL SUMMARY
          </h2>
          <p style={{ fontSize: "12px", marginTop: "4px", textAlign: "justify" }}>
            {resumeSummary}
          </p>

          <h2 style={{ fontSize: "14px", fontWeight: "bold", borderBottom: "1px solid #444", marginTop: "14px", paddingBottom: "2px" }}>
            EDUCATION
          </h2>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginTop: "4px" }}>
            <strong>{profile.education.degree}</strong>
            <span>{profile.education.year}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "#333" }}>
            <span>{profile.education.school}</span>
            <span>{profile.education.score}</span>
          </div>

          <h2 style={{ fontSize: "14px", fontWeight: "bold", borderBottom: "1px solid #444", marginTop: "14px", paddingBottom: "2px" }}>
            TECHNICAL SKILLS
          </h2>
          <p style={{ fontSize: "12px", marginTop: "4px" }}>
            <strong>Core Skills:</strong> {profile.skills.join(", ")}
          </p>

          <h2 style={{ fontSize: "14px", fontWeight: "bold", borderBottom: "1px solid #444", marginTop: "14px", paddingBottom: "2px" }}>
            ACADEMIC PROJECTS
          </h2>
          {getTailoredProjects(profile, activeJob).map((proj, idx) => (
            <div key={idx} style={{ marginTop: "8px", fontSize: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <strong>{proj.title}</strong>
                <span style={{ fontSize: "11px", color: "#555" }}>({proj.tech.join(", ")})</span>
              </div>
              <ul style={{ margin: "4px 0 0 16px", padding: 0 }}>
                {proj.descriptionPoints.map((pt, pIdx) => (
                  <li key={pIdx} style={{ marginBottom: "2px" }}>{pt}</li>
                ))}
              </ul>
            </div>
          ))}

          <h2 style={{ fontSize: "14px", fontWeight: "bold", borderBottom: "1px solid #444", marginTop: "14px", paddingBottom: "2px" }}>
            INTERNSHIP EXPERIENCE
          </h2>
          {profile.experience.map((exp, idx) => (
            <div key={idx} style={{ marginTop: "8px", fontSize: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <strong>{exp.role} - {exp.company}</strong>
                <span>{exp.duration}</span>
              </div>
              <ul style={{ margin: "4px 0 0 16px", padding: 0 }}>
                {exp.points.map((pt, pIdx) => (
                  <li key={pIdx} style={{ marginBottom: "2px" }}>{pt}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {/* ---------------------------------------------------------
          MAIN RESPONSIVE APP SHELL (Mobile / Tablet / Desktop)
          --------------------------------------------------------- */}
      <div className="no-print app-shell">

        {/* ---------------------------------------------------------
            FLOATING PUSH NOTIFICATION
            --------------------------------------------------------- */}
        {activePush && (
          <div className="slide-up push-toast" style={{ background: "rgba(17, 24, 39, 0.96)", backdropFilter: "blur(12px)", borderRadius: 14, padding: "12px 14px", border: "1px solid rgba(255,255,255,0.12)", color: "#FFF", zIndex: 99, display: "flex", gap: 10, boxShadow: "0 10px 25px rgba(0,0,0,0.2)" }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: "var(--primary)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 16, flexShrink: 0 }}>
              {activePush.title.charAt(0)}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 12, fontWeight: 800, color: "#5EEAD4" }}>{activePush.title}</span>
                <span style={{ fontSize: 9.5, color: "#FFF", opacity: 0.6 }}>{activePush.time}</span>
              </div>
              <p style={{ fontSize: 11.5, color: "#E0E6F0", margin: "2px 0 6px", lineHeight: 1.35 }}>{activePush.body}</p>
              
              {activePush.jobObj && (
                <div style={{ display: "flex", gap: 8 }}>
                  <button 
                    onClick={() => {
                      handleOpenResumeBuilder(activePush.jobObj);
                      setActivePush(null);
                    }} 
                    style={{ background: "#4CAF50", color: "#FFF", border: "none", borderRadius: 8, padding: "5px 10px", fontSize: 10.5, fontWeight: 700, cursor: "pointer" }}
                  >
                    Generate Resume
                  </button>
                  <button 
                    onClick={() => setActivePush(null)} 
                    style={{ background: "transparent", color: "#FFF", border: "1px solid rgba(255,255,255,0.3)", borderRadius: 8, padding: "5px 10px", fontSize: 10.5, fontWeight: 600, cursor: "pointer" }}
                  >
                    Dismiss
                  </button>
                </div>
              )}
            </div>
            <button onClick={() => setActivePush(null)} style={{ background: "none", border: "none", color: "#FFF", opacity: 0.5, alignSelf: "flex-start", cursor: "pointer" }}>
              <X size={14} />
            </button>
          </div>
        )}

        {/* ---------------------------------------------------------
            NOTIFICATION SLIDE-OUT PANEL
            --------------------------------------------------------- */}
        {showNotificationsList && (
          <div className="fade-in notif-drawer">
            <div style={{ background: "var(--header-bg)", padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Bell size={18} color="#FFF" />
                <h2 style={{ fontSize: 16, fontWeight: 800, color: "#FFF", margin: 0 }}>All Notifications</h2>
              </div>
              <button 
                onClick={() => setShowNotificationsList(false)} 
                style={{ background: "rgba(255,255,255,0.15)", border: "none", width: 28, height: 28, borderRadius: 999, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
              >
                <X size={15} color="#FFF" />
              </button>
            </div>

            <div style={{ flex: 1, padding: "16px 20px", overflowY: "auto", display: "flex", flexDirection: "column", gap: 10 }}>
              {notifications.map(n => (
                <div key={n.id} style={{ background: "white", padding: 14, borderRadius: 14, boxShadow: "var(--shadow-sm)", borderLeft: `3px solid ${n.read ? "#CCC" : "var(--primary)"}`, opacity: n.read ? 0.8 : 1 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 3 }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text-main)" }}>{n.title}</span>
                    <span style={{ fontSize: 10, color: "var(--text-faint)" }}>{n.time}</span>
                  </div>
                  <p style={{ fontSize: 11.5, color: "var(--text-body)", lineHeight: 1.4 }}>{n.body}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ---------------------------------------------------------
            DESKTOP SIDEBAR NAVIGATION (>= 900px)
            --------------------------------------------------------- */}
        <aside className="desktop-sidebar">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24, padding: "0 6px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <img
                src={jobSaathiLogo}
                alt="JobSaathi"
                style={{ height: 42, width: "auto", display: "block", borderRadius: 8 }}
              />
            </div>
            <button
              onClick={() => setShowNotificationsList(true)}
              style={{ position: "relative", width: 34, height: 34, borderRadius: 999, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(255,255,255,0.1)", border: "none", cursor: "pointer" }}
              title="Notifications"
            >
              <Bell size={15} color="#FFFFFF" />
              {notifications.some(n => !n.read) && (
                <span style={{ position: "absolute", top: 2, right: 2, width: 8, height: 8, borderRadius: 999, background: "var(--red)" }} />
              )}
            </button>
          </div>

          <nav style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
            <button
              onClick={() => { setIsResumeCustomizing(false); setScreen("home"); }}
              className={`desktop-sidebar-btn ${screen === "home" ? "active" : ""}`}
            >
              <Home size={18} />
              <span>Home &amp; Matches</span>
            </button>
            <button
              onClick={() => { setIsResumeCustomizing(false); setScreen("records"); }}
              className={`desktop-sidebar-btn ${screen === "records" ? "active" : ""}`}
            >
              <FileText size={18} />
              <span>Application Tracker</span>
            </button>
            <button
              onClick={() => { setIsResumeCustomizing(false); setScreen("saathi"); }}
              className={`desktop-sidebar-btn ${screen === "saathi" ? "active" : ""}`}
            >
              <Bot size={18} />
              <span>Saathi AI</span>
            </button>
            <button
              onClick={() => { setIsResumeCustomizing(false); setScreen("board"); }}
              className={`desktop-sidebar-btn ${screen === "board" ? "active" : ""}`}
            >
              <GraduationCap size={18} />
              <span>My Profile Board</span>
            </button>
            <button
              onClick={() => requireAuth(() => { setMockInterviewJob(null); setShowMockInterview(true); }, "Login or create an account to start AI Mock Interview.")}
              className="desktop-sidebar-btn"
            >
              <Mic size={18} />
              <span>AI Mock Interview</span>
            </button>
            <button
              onClick={() => requireAuth(() => setShowCodingModal(true), "Login or create an account to use the Coding Compiler.")}
              className="desktop-sidebar-btn"
            >
              <Code2 size={18} />
              <span>Coding Compiler</span>
            </button>
            <button
              onClick={() => requireAuth(() => setShowPracticeStudio(true), "Login or create an account to start Practice Studio (40 Qs).")}
              className="desktop-sidebar-btn"
            >
              <Award size={18} />
              <span>Practice Studio</span>
            </button>

            {!isStandaloneApp && (
              <div style={{ marginTop: 10 }}>
                <button
                  onClick={handleInstallPwa}
                  className="action-btn"
                  style={{ width: "100%", padding: "10px 14px", borderRadius: 12, border: "1px solid rgba(255,255,255,0.4)", background: "#FFFFFF", color: "var(--primary)", fontSize: 12.5, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", gap: 7, cursor: "pointer" }}
                >
                  <Download size={15} />
                  <span>Install App</span>
                </button>
              </div>
            )}

            <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid rgba(255,255,255,0.18)" }}>
              <button
                onClick={() => { setIsResumeCustomizing(false); setAddStep(1); setScreen("add"); }}
                className="action-btn"
                style={{ width: "100%", padding: "11px 14px", borderRadius: 12, border: "1px solid rgba(255, 255, 255, 0.35)", background: "rgba(255, 255, 255, 0.16)", color: "#FFFFFF", fontSize: 13, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, cursor: "pointer" }}
              >
                <Plus size={16} strokeWidth={2.5} />
                <span>Log Application</span>
              </button>
            </div>
          </nav>

          {/* Mini Profile Footer + Account Switch */}
          <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
            <div
              onClick={() => { setIsResumeCustomizing(false); setScreen("board"); }}
              style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px", borderRadius: 14, background: "rgba(255,255,255,0.14)", cursor: "pointer" }}
            >
              <div style={{ width: 36, height: 36, borderRadius: 999, background: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, fontWeight: 800, color: "var(--primary)", flexShrink: 0, overflow: "hidden" }}>
                {profile.avatar ? (
                  <img src={profile.avatar} alt={profile.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                ) : (
                  profile.name.charAt(0)
                )}
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: "#FFF", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{profile.name}</div>
                <div style={{ fontSize: 10.5, color: "rgba(255,255,255,0.8)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{profile.education.year}</div>
              </div>
            </div>
            <button
              onClick={() => {
                if (isLoggedIn) {
                  handleSignOut();
                } else {
                  setAuthError("");
                  setAuthInfo("");
                  setAuthScreen("login");
                }
              }}
              className="action-btn"
              style={{ width: "100%", padding: "8px 12px", borderRadius: 10, border: "1px solid rgba(255,255,255,0.25)", background: "transparent", color: "#FFFFFF", fontSize: 12, fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, cursor: "pointer" }}
            >
              <LogOut size={14} />
              <span>{isLoggedIn ? "Sign Out" : "Login / Create Account"}</span>
            </button>
          </div>
        </aside>

        {/* ---------------------------------------------------------
            SCREEN CONTENT INJECTION
            --------------------------------------------------------- */}
        <div className="screen-scroll">
          <div className="screen-inner">
          
          {/* 1. HOME SCREEN */}
          {screen === "home" && !isResumeCustomizing && (
            <div className="screen-pad-bottom">
              
              {/* Header (Matches User Mockup: Teal Header + Location + JOBSAATHI Logo + Search + QrCode + 4 Sub-tabs) */}
              <div className="desktop-hero-banner" style={{ background: "var(--header-bg)", padding: "max(10px, env(safe-area-inset-top, 10px)) 16px 0", position: "relative" }}>
                {/* Clickable User Location row */}
                <button
                  type="button"
                  onClick={() => {
                    setLocationInput(profile.location || "");
                    setShowLocationModal(true);
                  }}
                  style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11.5, color: "rgba(255,255,255,0.95)", fontWeight: 600, marginBottom: 10, background: "transparent", border: "none", padding: "2px 0", cursor: "pointer" }}
                  title="Change your location"
                >
                  <MapPin size={12} color="#FFFFFF" />
                  <span>{profile.location || "Set your location"}</span>
                  <ChevronDown size={13} color="#FFFFFF" />
                </button>

                {/* Brand & Actions row */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <button
                      type="button"
                      onClick={() => setMobileMenuOpen(true)}
                      className="desktop-hide-menu-icon"
                      aria-label="Open menu"
                      style={{ background: "transparent", border: "none", padding: 4, marginLeft: -4, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
                    >
                      <Menu size={22} color="#FFFFFF" />
                    </button>
                    <img
                      src={jobSaathiLogo}
                      alt="JobSaathi"
                      style={{ height: 36, width: "auto", display: "block" }}
                    />
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    {!isStandaloneApp && (
                      <button
                        onClick={handleInstallPwa}
                        className="action-btn"
                        style={{ background: "#FFFFFF", color: "var(--primary)", border: "none", borderRadius: 999, padding: "5px 10px", fontSize: 11, fontWeight: 800, display: "flex", alignItems: "center", gap: 4, cursor: "pointer" }}
                        title="Install JobSaathi App"
                      >
                        <Download size={13} /> Install
                      </button>
                    )}
                    <button
                      onClick={() => setShowNotificationsList(true)}
                      style={{ position: "relative", background: "transparent", border: "none", cursor: "pointer", padding: 2, display: "flex", alignItems: "center", justifyContent: "center" }}
                      title="Notifications"
                    >
                      <Bell size={20} color="#FFFFFF" strokeWidth={1.8} />
                      {notifications.some(n => !n.read) && (
                        <span style={{ position: "absolute", top: 1, right: 1, width: 7, height: 7, borderRadius: 999, background: "#EF4444" }} />
                      )}
                    </button>
                    <button
                      onClick={() => setScreen("records")}
                      style={{ background: "transparent", border: "none", cursor: "pointer", padding: 2, display: "flex", alignItems: "center", justifyContent: "center" }}
                      title="Application Tracker"
                    >
                      <Briefcase size={20} color="#FFFFFF" strokeWidth={1.8} />
                    </button>
                  </div>
                </div>

                {/* White Rounded Search Bar + Scanner Button */}
                <div style={{ display: "flex", alignItems: "center", gap: 10, paddingBottom: 10 }}>
                  <div style={{ flex: 1, background: "#FFFFFF", borderRadius: 10, padding: "9px 12px", display: "flex", alignItems: "center", gap: 8, boxShadow: "0 2px 6px rgba(0,0,0,0.06)" }}>
                    <Search size={16} color="#374151" />
                    <input
                      type="text"
                      placeholder='Search for "Jobs"'
                      value={homeSearch}
                      onChange={(e) => setHomeSearch(e.target.value)}
                      style={{ border: "none", outline: "none", fontSize: 13, width: "100%", color: "var(--text-main)", background: "transparent" }}
                    />
                    {homeSearch && (
                      <button onClick={() => setHomeSearch("")} style={{ background: "none", border: "none", cursor: "pointer", display: "flex" }}>
                        <X size={14} color="#6B7280" />
                      </button>
                    )}
                  </div>
                  <button
                    onClick={triggerScan}
                    className="action-btn"
                    title="Scan Career Portals"
                    style={{ background: "transparent", border: "1.5px solid rgba(255,255,255,0.65)", borderRadius: 8, width: 38, height: 38, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}
                  >
                    <QrCode size={20} color="#FFFFFF" strokeWidth={1.8} />
                  </button>
                </div>

                {/* Sub-tabs Row (Home | Jobs | Companies | Internships) */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "0 -16px", padding: "0 12px" }}>
                  {["Home", "Jobs", "Companies", "Internships"].map(tab => (
                    <button
                      key={tab}
                      onClick={() => setHomeSubTab(tab)}
                      style={{
                        flex: 1,
                        background: "transparent",
                        border: "none",
                        borderBottom: homeSubTab === tab ? "2.5px solid #FFFFFF" : "2.5px solid transparent",
                        color: homeSubTab === tab ? "#FFFFFF" : "rgba(255,255,255,0.85)",
                        fontSize: 12.5,
                        fontWeight: homeSubTab === tab ? 700 : 500,
                        padding: "8px 4px 10px",
                        cursor: "pointer"
                      }}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>

              {homeSubTab === "Companies" ? (
                <OfficialCareersView />
              ) : (
                <>
              {/* Find Your Next Job Hero Banner (Matches User 1st Mockup) */}
              <div className="section-pad">
                <div style={{ background: "linear-gradient(120deg, #FFFFFF 0%, #E6F7F6 60%, #CCF2F0 100%)", borderRadius: 18, padding: "18px 20px", border: "1px solid var(--border-color)", boxShadow: "var(--shadow-sm)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h2 style={{ fontSize: 21, fontWeight: 800, color: "var(--text-main)", margin: 0, lineHeight: 1.15, fontFamily: "var(--font-heading)" }}>
                      Find Your <br />
                      <span style={{ color: "var(--primary)" }}>Next Job</span>
                    </h2>
                    <p style={{ fontSize: 11.5, color: "var(--text-body)", margin: "6px 0 12px", lineHeight: 1.35, maxWidth: 220 }}>
                      Explore thousands of job opportunities from top companies.
                    </p>
                    <button
                      onClick={() => {
                        setHomeSubTab("Jobs");
                        document.getElementById("recommended-jobs-section")?.scrollIntoView({ behavior: "smooth" });
                      }}
                      className="action-btn"
                      style={{ background: "var(--primary)", color: "#FFFFFF", border: "none", borderRadius: 999, padding: "8px 16px", fontSize: 12, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 6 }}
                    >
                      Search Jobs <ArrowRight size={13} />
                    </button>
                  </div>
                  <div style={{ width: 76, height: 76, borderRadius: 20, background: "rgba(0, 169, 165, 0.14)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", flexShrink: 0, border: "1.5px solid rgba(0, 169, 165, 0.25)" }}>
                    <Briefcase size={30} color="var(--primary)" />
                    <span style={{ fontSize: 9.5, fontWeight: 800, color: "var(--primary)", marginTop: 4 }}>{computedJobs.length} Matches</span>
                  </div>
                </div>
              </div>

              {/* 4 Quick Job Type Filter Tiles (Full Time | Part Time | Remote | Fresher) */}
              <div className="section-pad">
                <div className="quick-filter-grid">
                  {[
                    { id: "Full Time", label: "Full Time", icon: Briefcase },
                    { id: "Part Time", label: "Part Time", icon: Clock },
                    { id: "Remote", label: "Remote", icon: Laptop },
                    { id: "Fresher", label: "Fresher", icon: TrendingUp }
                  ].map(item => {
                    const active = jobTypeFilter === item.id;
                    const IconComp = item.icon;
                    return (
                      <button
                        key={item.id}
                        onClick={() => setJobTypeFilter(active ? "All" : item.id)}
                        className="action-btn"
                        style={{
                          background: active ? "var(--primary-light)" : "#FFFFFF",
                          border: `1px solid ${active ? "var(--primary)" : "var(--border-color)"}`,
                          borderRadius: 14,
                          padding: "10px 6px",
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          gap: 6,
                          boxShadow: "var(--shadow-sm)"
                        }}
                      >
                        <div style={{ width: 32, height: 32, borderRadius: 999, background: active ? "var(--primary)" : "var(--primary-light)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <IconComp size={15} color={active ? "#FFFFFF" : "var(--primary)"} />
                        </div>
                        <span style={{ fontSize: 10.5, fontWeight: 700, color: active ? "var(--primary)" : "var(--text-main)" }}>
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Recommended Jobs for You (Matches User 1st Mockup) */}
              <div id="recommended-jobs-section" className="section-pad">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <h2 style={{ fontSize: 15.5, fontWeight: 800, color: "var(--text-main)", margin: 0, fontFamily: "var(--font-heading)" }}>
                    {homeSubTab === "Internships" ? "Internships & Entry Roles" : "Recommended Jobs for You"}
                  </h2>
                  <button
                    onClick={() => {
                      setJobTypeFilter("All");
                      setCategoryFilter("All Categories");
                      setShowAllJobs(!showAllJobs);
                    }}
                    style={{ background: "none", border: "none", color: "var(--primary)", fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", gap: 4, cursor: "pointer" }}
                  >
                    {showAllJobs ? "Show Less" : "View All"} <ArrowRight size={13} />
                  </button>
                </div>

                {/* Database-Driven Live Job Stats Strip */}
                {jobStats && (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(105px, 1fr))", gap: 8, marginBottom: 12 }}>
                    {[
                      { label: "Active Jobs", val: jobStats.totalActiveJobs },
                      { label: "Companies", val: jobStats.hiringCompanies },
                      { label: "Remote", val: jobStats.remoteJobs },
                      { label: "Internships", val: jobStats.internships },
                      { label: "Added Today", val: jobStats.addedToday },
                      { label: "Verified", val: jobStats.verifiedJobs }
                    ].map(stat => (
                      <div key={stat.label} style={{ background: "#FFFFFF", border: "1px solid var(--border-color)", borderRadius: 12, padding: "8px 10px", textAlign: "center" }}>
                        <div style={{ fontSize: 15, fontWeight: 800, color: "var(--primary)" }}>{stat.val ?? 0}</div>
                        <div style={{ fontSize: 10, fontWeight: 600, color: "var(--text-faint)" }}>{stat.label}</div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Category Filter Pills */}
                <div className="no-scrollbar" style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4, marginBottom: 14 }}>
                  {JOB_CATEGORIES.map(cat => (
                    <button
                      key={cat}
                      onClick={() => setCategoryFilter(cat)}
                      style={{
                        border: `1px solid ${categoryFilter === cat ? "var(--primary)" : "var(--border-color)"}`,
                        background: categoryFilter === cat ? "var(--primary)" : "#FFFFFF",
                        color: categoryFilter === cat ? "#FFFFFF" : "var(--text-body)",
                        borderRadius: 999,
                        padding: "5px 12px",
                        fontSize: 11,
                        fontWeight: 600,
                        whiteSpace: "nowrap",
                        cursor: "pointer"
                      }}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* Work Mode, Verified & Sort Controls */}
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 4, marginBottom: 12 }}>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {["All", "Remote", "Hybrid", "On-site"].map(mode => (
                      <button
                        key={mode}
                        onClick={() => setWorkModeFilter(mode)}
                        style={{
                          border: `1px solid ${workModeFilter === mode ? "var(--primary)" : "var(--border-color)"}`,
                          background: workModeFilter === mode ? "var(--primary-light)" : "#FFFFFF",
                          color: workModeFilter === mode ? "var(--primary)" : "var(--text-body)",
                          borderRadius: 999,
                          padding: "4px 10px",
                          fontSize: 10.5,
                          fontWeight: 600,
                          cursor: "pointer"
                        }}
                      >
                        {mode === "All" ? "All Modes" : mode}
                      </button>
                    ))}
                    <button
                      onClick={() => setVerifiedOnly(v => !v)}
                      style={{
                        border: `1px solid ${verifiedOnly ? "var(--primary)" : "var(--border-color)"}`,
                        background: verifiedOnly ? "var(--primary-light)" : "#FFFFFF",
                        color: verifiedOnly ? "var(--primary)" : "var(--text-body)",
                        borderRadius: 999,
                        padding: "4px 10px",
                        fontSize: 10.5,
                        fontWeight: 600,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: 4
                      }}
                    >
                      <ShieldCheck size={11} /> Verified Only
                    </button>
                  </div>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    aria-label="Sort jobs"
                    style={{
                      border: "1px solid var(--border-color)",
                      background: "#FFFFFF",
                      color: "var(--text-main)",
                      borderRadius: 999,
                      padding: "4px 10px",
                      fontSize: 10.5,
                      fontWeight: 600,
                      cursor: "pointer"
                    }}
                  >
                    <option value="latest">Sort: Latest Jobs</option>
                    <option value="salary_desc">Salary: High to Low</option>
                    <option value="salary_asc">Salary: Low to High</option>
                    <option value="updated">Recently Updated</option>
                  </select>
                </div>

                {/* Compare Jobs Bar */}
                {compareJobIds.length > 0 && (
                  <div style={{ background: "var(--primary-light)", border: "1px solid #CCF2F0", borderRadius: 12, padding: "8px 12px", marginBottom: 12, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: "var(--text-main)" }}>
                      {compareJobIds.length === 1 ? "Select 1 more job to compare" : "2 jobs selected for comparison"}
                    </span>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        onClick={() => setCompareJobIds([])}
                        style={{ background: "none", border: "none", color: "var(--text-faint)", fontSize: 11, fontWeight: 600, cursor: "pointer" }}
                      >
                        Clear
                      </button>
                      {compareJobIds.length === 2 && (
                        <button
                          onClick={() => setShowCompareModal(true)}
                          className="action-btn"
                          style={{ background: "var(--primary)", color: "#FFFFFF", border: "none", borderRadius: 999, padding: "5px 12px", fontSize: 11, fontWeight: 700 }}
                        >
                          Compare Jobs
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {jobsLoading && (
                  <div className="jobs-grid" style={{ marginBottom: 12 }}>
                    {[1, 2, 3, 4].map(n => (
                      <div key={n} className="glass-card" style={{ background: "#FFFFFF", borderRadius: 16, padding: 14, opacity: 0.65 }}>
                        <div style={{ height: 16, width: "60%", background: "#E5E7EB", borderRadius: 6, marginBottom: 8 }} />
                        <div style={{ height: 12, width: "40%", background: "#F3F4F6", borderRadius: 6, marginBottom: 12 }} />
                        <div style={{ height: 28, width: "100%", background: "#F3F4F6", borderRadius: 999 }} />
                      </div>
                    ))}
                  </div>
                )}

                {!jobsLoading && jobsError && (
                  <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 14, padding: 14, marginBottom: 12, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                    <span style={{ fontSize: 12, color: "#991B1B", fontWeight: 600 }}>{jobsError}</span>
                    <button onClick={fetchLiveJobs} className="action-btn" style={{ background: "#DC2626", color: "#FFFFFF", border: "none", borderRadius: 999, padding: "5px 12px", fontSize: 11, fontWeight: 700 }}>
                      Retry
                    </button>
                  </div>
                )}

                <div className="jobs-grid">
                  {computedJobs
                    .filter(job => {
                      if (homeSubTab === "Internships") {
                        return job.jobType === "Internship" || job.role.toLowerCase().includes("intern");
                      }
                      return true;
                    })
                    .filter(job => {
                      if (categoryFilter === "All Categories") return true;
                      return (job.category || "IT & Software Development") === categoryFilter;
                    })
                    .filter(job => {
                      if (jobTypeFilter === "Remote") return job.jobType === "Remote" || job.location.toLowerCase().includes("remote") || job.location.toLowerCase().includes("hybrid");
                      if (jobTypeFilter === "Fresher") return job.experience.toLowerCase().includes("fresher") || job.experience.toLowerCase().includes("0");
                      if (jobTypeFilter === "Part Time") return job.jobType === "Internship" || job.role.toLowerCase().includes("intern");
                      return true;
                    })
                    .filter(job => {
                      if (!homeSearch.trim()) return true;
                      const q = homeSearch.toLowerCase();
                      return (
                        job.company.toLowerCase().includes(q) ||
                        job.role.toLowerCase().includes(q) ||
                        job.location.toLowerCase().includes(q) ||
                        job.jd.skills.some(s => s.toLowerCase().includes(q))
                      );
                    })
                    .slice(0, showAllJobs ? undefined : 4)
                    .map(job => {
                      const isSaved = savedJobIds.includes(job.id);
                      const isCompared = compareJobIds.includes(job.id);
                      return (
                        <div
                          key={job.id}
                          className="glass-card"
                          style={{ background: "#FFFFFF", borderRadius: 16, padding: 14, display: "flex", flexDirection: "column", gap: 10 }}
                        >
                          <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                            {/* Company Logo Box */}
                            <div style={{ width: 46, height: 46, borderRadius: 12, background: "#F8FAFA", border: "1px solid var(--border-color)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: job.initial && job.initial.length > 2 ? 12 : 16, color: job.accent, flexShrink: 0 }}>
                              {job.initial || job.company.charAt(0)}
                            </div>

                            {/* Job Details */}
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 6 }}>
                                <div style={{ minWidth: 0 }}>
                                  <h3 style={{ fontSize: 14, fontWeight: 700, color: "var(--text-main)", margin: 0 }}>{job.role}</h3>
                                  <p style={{ fontSize: 11.5, color: "var(--text-body)", margin: "2px 0 0" }}>
                                    {job.company} • {job.location}
                                  </p>
                                </div>
                                <button
                                  onClick={() => setSavedJobIds(prev => isSaved ? prev.filter(id => id !== job.id) : [...prev, job.id])}
                                  style={{ background: "none", border: "none", cursor: "pointer", padding: 2, flexShrink: 0 }}
                                  title={isSaved ? "Remove bookmark" : "Save job"}
                                >
                                  <Bookmark size={16} color={isSaved ? "var(--primary)" : "var(--text-faint)"} fill={isSaved ? "var(--primary)" : "none"} />
                                </button>
                              </div>

                              {/* Meta row */}
                              <div style={{ display: "flex", flexWrap: "wrap", gap: 10, fontSize: 10.5, color: "var(--text-faint)", marginTop: 6 }}>
                                <span style={{ display: "flex", alignItems: "center", gap: 3 }}>
                                  <Briefcase size={11} /> {job.experience}
                                </span>
                                <span style={{ display: "flex", alignItems: "center", gap: 3 }}>
                                  <GraduationCap size={11} /> {job.matchScore}% Skill Match
                                </span>
                                {job.salary && (
                                  <span style={{ fontWeight: 700, color: "var(--text-main)" }}>{job.salary}</span>
                                )}
                              </div>

                              {/* Requisition & Expiry transparency line */}
                              <div style={{ fontSize: 9.5, color: "var(--text-faint)", marginTop: 4 }}>
                                Req: {job.requisitionId || `JS-${job.id}`} • Posted {job.postedDate || job.postedAgo} • Closes {job.expiryDate || "Open"}
                              </div>
                            </div>
                          </div>

                              {/* Actions row: Details, Prepare, Resume, Compare, Share, Apply Now */}
                          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 6, paddingTop: 6, borderTop: "1px solid var(--border-color)" }}>
                            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
                              <button
                                onClick={() => setDetailsJob(job)}
                                className="action-btn"
                                style={{ background: "#F3F4F6", border: "none", color: "var(--text-main)", borderRadius: 999, padding: "6px 10px", fontSize: 10.5, fontWeight: 700, display: "flex", alignItems: "center", gap: 4 }}
                              >
                                <Eye size={11} /> Details
                              </button>
                              <button
                                onClick={() => requireAuth(() => setPrepareJob(job), "Login or create an account to prepare for this role.")}
                                className="action-btn"
                                style={{ background: "var(--primary-light)", border: "none", color: "var(--primary)", borderRadius: 999, padding: "6px 10px", fontSize: 10.5, fontWeight: 700, display: "flex", alignItems: "center", gap: 4 }}
                              >
                                <Sparkles size={11} /> Prepare
                              </button>
                              <button
                                onClick={() => handleOpenResumeBuilder(job)}
                                className="action-btn"
                                style={{ background: "#F3F4F6", border: "none", color: "var(--text-main)", borderRadius: 999, padding: "6px 10px", fontSize: 10.5, fontWeight: 700, display: "flex", alignItems: "center", gap: 4 }}
                              >
                                <FileText size={11} /> Resume
                              </button>
                              <button
                                onClick={() => setCompareJobIds(prev => isCompared ? prev.filter(id => id !== job.id) : prev.length < 2 ? [...prev, job.id] : [prev[1], job.id])}
                                className="action-btn"
                                style={{ background: isCompared ? "#FEF3C7" : "#F3F4F6", border: "none", color: isCompared ? "#92400E" : "var(--text-body)", borderRadius: 999, padding: "6px 10px", fontSize: 10.5, fontWeight: 700 }}
                              >
                                {isCompared ? "✓ Compare" : "Compare"}
                              </button>
                              <button
                                onClick={() => {
                                  const shareUrl = `${window.location.origin}/?job=${job.id}`;
                                  if (navigator.share) {
                                    navigator.share({ title: `${job.role} at ${job.company}`, url: shareUrl }).catch(() => {});
                                  } else if (navigator.clipboard) {
                                    navigator.clipboard.writeText(shareUrl).catch(() => {});
                                  }
                                }}
                                title="Share job"
                                className="action-btn"
                                style={{ background: "#F3F4F6", border: "none", color: "var(--text-body)", borderRadius: 999, padding: "6px 8px", fontSize: 10.5, fontWeight: 700, display: "flex", alignItems: "center" }}
                              >
                                <Share2 size={11} />
                              </button>
                            </div>

                            <button
                              onClick={() => triggerHandoff(job)}
                              className="action-btn"
                              style={{ background: "var(--primary)", border: "none", color: "#FFFFFF", borderRadius: 999, padding: "7px 14px", fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", gap: 5 }}
                            >
                              Apply Now
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>

                {computedJobs.length === 0 ? (
                  <div style={{ background: "#FFFFFF", border: "1px solid var(--border-color)", borderRadius: 16, padding: 24, textAlign: "center" }}>
                    <p style={{ fontSize: 13.5, fontWeight: 700, color: "var(--text-main)", margin: "0 0 6px" }}>
                      No live job listings synced yet
                    </p>
                    <p style={{ fontSize: 11.5, color: "var(--text-faint)", margin: "0 0 14px" }}>
                      Sync live openings from ATS career feeds or explore Official Company Careers.
                    </p>
                    <div style={{ display: "flex", justifyContent: "center", gap: 10, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        onClick={triggerScan}
                        disabled={isScanning}
                        className="action-btn"
                        style={{ background: "var(--primary)", color: "#FFFFFF", border: "none", borderRadius: 999, padding: "8px 16px", fontSize: 12, fontWeight: 700 }}
                      >
                        {isScanning ? "Syncing..." : "Sync Live ATS Jobs"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setHomeSubTab("Companies")}
                        className="action-btn"
                        style={{ background: "var(--primary-light)", color: "var(--primary)", border: "none", borderRadius: 999, padding: "8px 16px", fontSize: 12, fontWeight: 700 }}
                      >
                        Official Company Portals →
                      </button>
                    </div>
                  </div>
                ) : null}

                {computedJobs.length > 4 && (
                  <div style={{ display: "flex", justifyContent: "center", marginTop: 14 }}>
                    <button
                      onClick={() => setShowAllJobs(!showAllJobs)}
                      className="action-btn"
                      style={{ background: "var(--primary-light)", color: "var(--text-main)", border: "1px solid #D5EEEC", borderRadius: 999, padding: "8px 18px", fontSize: 12, fontWeight: 700 }}
                    >
                      {showAllJobs ? "Show Fewer Jobs ↑" : "View More Jobs ↓"}
                    </button>
                  </div>
                )}
              </div>

              {/* Match Gauge Card + Career Page Scanner Grid */}
              <div className="home-top-grid">
              {/* Match Gauge Card */}
              <div className="section-pad">
                <div style={{ background: "#FFF", borderRadius: 16, padding: 18, border: "1px solid var(--border-color)", boxShadow: "var(--shadow-sm)" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ width: 32, height: 32, borderRadius: 8, background: "var(--primary-light)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <TrendingUp size={16} color="var(--primary)" />
                    </div>
                    <div>
                      <h3 style={{ fontSize: 14.5, fontWeight: 800, color: "var(--text-main)", margin: 0 }}>Average Match Score</h3>
                      <p style={{ fontSize: 11, color: "var(--text-faint)", margin: 0 }}>Across target companies</p>
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 20, marginTop: 14 }}>
                    {/* SVG Radial Gauge */}
                    <div style={{ position: "relative", width: 84, height: 84, flexShrink: 0 }}>
                      <svg width="84" height="84" viewBox="0 0 84 84">
                        <circle cx="42" cy="42" r="34" stroke="#EEF0F5" strokeWidth="6.5" fill="transparent" />
                        <circle 
                          cx="42" 
                          cy="42" 
                          r="34" 
                          stroke="var(--primary)" 
                          strokeWidth="7.5" 
                          fill="transparent" 
                          strokeDasharray={2 * Math.PI * 34} 
                          strokeDashoffset={2 * Math.PI * 34 * (1 - averageMatchScore / 100)} 
                          strokeLinecap="round" 
                          transform="rotate(-90 42 42)"
                        />
                      </svg>
                      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                        <span style={{ fontSize: 20, fontWeight: 800, color: "var(--text-main)" }}>{averageMatchScore}%</span>
                      </div>
                    </div>

                    <div>
                      <div style={{ background: "var(--primary-light)", borderRadius: 10, padding: "8px 12px", borderLeft: `3.5px solid var(--primary)` }}>
                        <p style={{ fontSize: 11.5, color: "var(--primary)", fontWeight: 700, margin: 0 }}>AI Insight</p>
                        <p style={{ fontSize: 11, color: "var(--text-body)", margin: "2px 0 0", lineHeight: 1.35 }}>
                          {topMissingSkills.length === 0 ? (
                            <>Your profile already covers all required skills across current listings ({averageMatchScore}%).</>
                          ) : topMissingSkills.length === 1 ? (
                            <>Add <strong>{topMissingSkills[0]}</strong> to increase match rate to <strong>{projectedMatchScore}%</strong>.</>
                          ) : (
                            <>Add <strong>{topMissingSkills[0]}</strong> and <strong>{topMissingSkills[1]}</strong> to increase match rate to <strong>{projectedMatchScore}%</strong>.</>
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Career Pages Scanners Monitor */}
              <div className="section-pad">
                <div style={{ background: "linear-gradient(135deg, #00A9A5 0%, #008B87 100%)", borderRadius: 16, padding: 18, color: "#FFF", position: "relative", overflow: "hidden", boxShadow: "var(--shadow-sm)", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                  
                  {/* Radar Circles (active when scanning) */}
                  {isScanning && (
                    <div style={{ position: "absolute", right: 28, top: 28, width: 60, height: 60 }}>
                      <div className="animate-sonar" style={{ width: "100%", height: "100%" }} />
                      <div className="animate-sonar" style={{ width: "100%", height: "100%", animationDelay: "0.6s" }} />
                      <div className="animate-sonar" style={{ width: "100%", height: "100%", animationDelay: "1.2s" }} />
                    </div>
                  )}

                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ width: 34, height: 34, borderRadius: 10, background: "rgba(255,255,255,0.18)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <Building2 size={16} color="#FFFFFF" />
                    </div>
                    <div>
                      <h3 style={{ fontSize: 14.5, fontWeight: 800, margin: 0, color: "#FFF" }}>Career Page Scanner</h3>
                      <p style={{ fontSize: 11, color: "rgba(255,255,255,0.85)", margin: 0 }}>Watching 7 official portals directly</p>
                    </div>
                  </div>

                  <div style={{ marginTop: 14 }}>
                    {isScanning ? (
                      <div>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#FFFFFF", marginBottom: 4 }}>
                          <span>Checking {scanCompany}'s careers index...</span>
                          <span>{scanProgress}%</span>
                        </div>
                        <div style={{ width: "100%", height: 5, background: "rgba(255,255,255,0.25)", borderRadius: 99 }}>
                          <div style={{ height: "100%", width: `${scanProgress}%`, background: "#FFFFFF", borderRadius: 99, transition: "width 0.25s ease" }} />
                        </div>
                      </div>
                    ) : (
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                        <div style={{ flex: 1 }}>
                          <p style={{ fontSize: 11.5, color: "#FFFFFF", margin: 0 }}>
                            {hasScannedOnce ? "Last scan completed just now." : "Last checked: 20 mins ago (robots.txt OK)"}
                          </p>
                          <span style={{ fontSize: 9.5, color: "rgba(255,255,255,0.85)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.02em" }}>
                            No auto-apply. Fully compliant.
                          </span>
                        </div>
                        <button 
                          onClick={triggerScan} 
                          className="action-btn"
                          style={{ padding: "8px 14px", borderRadius: 10, background: "#FFFFFF", border: "none", color: "var(--primary)", fontSize: 11.5, fontWeight: 800, display: "flex", alignItems: "center", gap: 5, cursor: "pointer", flexShrink: 0 }}
                        >
                          <Play size={10} fill="var(--primary)" /> Scan Now
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              </div>

              {/* Interview Prep Mock Tests Dashboard Banner */}
              <div className="section-pad">
                <div style={{ background: "white", borderRadius: 16, padding: 16, boxShadow: "var(--shadow-sm)", border: "1px solid var(--border-color)" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div style={{ width: 30, height: 30, borderRadius: 8, background: "var(--primary-light)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <GraduationCap size={16} color="var(--primary)" />
                      </div>
                      <h3 style={{ fontSize: 13.5, fontWeight: 800, color: "var(--text-main)", margin: 0 }}>Practice Interview Mock Tests</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => requireAuth(() => setShowPracticeStudio(true), "Login or create an account to start Practice Studio (40 Qs).")}
                      className="action-btn"
                      style={{ fontSize: 10.5, fontWeight: 700, color: "#FFFFFF", background: "#145943", border: "none", padding: "5px 10px", borderRadius: 999 }}
                    >
                      Practice Studio (40 Qs) →
                    </button>
                  </div>
                  <p style={{ fontSize: 11, color: "var(--text-body)", margin: "0 0 12px", lineHeight: 1.4 }}>
                    Practice MCQ tests tailored for TCS, Amazon, and Deloitte, or open the full 40-question Practice Studio.
                  </p>
                  
                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => startMockTest("TCS")}
                      className="action-btn"
                      style={{ flex: 1, padding: "7px 0", borderRadius: 8, background: "var(--blue-light)", color: "var(--blue-dark)", border: "none", fontSize: 11, fontWeight: 800, cursor: "pointer" }}
                    >
                      TCS (Java)
                    </button>
                    <button
                      type="button"
                      onClick={() => startMockTest("Amazon")}
                      className="action-btn"
                      style={{ flex: 1, padding: "7px 0", borderRadius: 8, background: "var(--primary-light)", color: "var(--primary)", border: "none", fontSize: 11, fontWeight: 800, cursor: "pointer" }}
                    >
                      Amazon (SysDesign)
                    </button>
                    <button
                      type="button"
                      onClick={() => startMockTest("Deloitte")}
                      className="action-btn"
                      style={{ flex: 1, padding: "7px 0", borderRadius: 8, background: "var(--teal-bg)", color: "var(--teal)", border: "none", fontSize: 11, fontWeight: 800, cursor: "pointer" }}
                    >
                      Deloitte (PowerBI)
                    </button>
                  </div>
                </div>
              </div>

              {/* Dynamic Jobs Matches (Moved to Recommended Jobs section above, keeping Match & Scanner + Mock Tests below) */}
              </>
              )}
            </div>
          )}

          {/* 2. RECORDS TRACKER SCREEN */}
          {screen === "records" && (
            <div className="screen-pad-bottom">
              <div className="desktop-hero-banner" style={{ background: "var(--header-bg)", padding: "18px 20px 24px", borderBottomLeftRadius: 28, borderBottomRightRadius: 28 }}>
                <h1 style={{ fontSize: 20, fontWeight: 800, color: "#FFFFFF", margin: 0, fontFamily: "var(--font-heading)" }}>
                  Application Tracker
                </h1>
                <p style={{ fontSize: 12.5, color: "rgba(255,255,255,0.85)", marginTop: 4, lineHeight: 1.3 }}>
                  Monitor the status of your applications, resume history, and interview funnels.
                </p>
              </div>

              {/* Status Stats Summary Grid */}
              <div className="section-pad">
                <div className="quick-filter-grid">
                  {[
                    { label: "Saved", val: applications.filter(a => a.status === "Saved").length, color: "#E0E6F0", text: "var(--text-main)" },
                    { label: "Applied", val: applications.filter(a => a.status === "Applied").length, color: "var(--blue-light)", text: "var(--blue-dark)" },
                    { label: "Interview", val: applications.filter(a => a.status === "Interview").length, color: "var(--primary-light)", text: "var(--primary)" },
                    { label: "Offer", val: applications.filter(a => a.status === "Offer").length, color: "var(--green-bg)", text: "var(--green)" }
                  ].map(stat => (
                    <div key={stat.label} style={{ background: "#FFF", borderRadius: 12, padding: "10px 8px", textAlign: "center", boxShadow: "var(--shadow-sm)" }}>
                      <span style={{ fontSize: 17, fontWeight: 800, color: stat.text }}>{stat.val}</span>
                      <p style={{ fontSize: 10, color: "var(--text-faint)", margin: "1px 0 0" }}>{stat.label}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tracker search and CTA */}
              <div className="section-pad" style={{ display: "flex", gap: 10 }}>
                <div style={{ flex: 1, background: "white", borderRadius: 12, border: "1px solid var(--border-color)", padding: "10px 14px", display: "flex", alignItems: "center", gap: 8 }}>
                  <Search size={15} color="var(--text-faint)" />
                  <input 
                    type="text" 
                    placeholder="Search apps..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{ border: "none", outline: "none", fontSize: 12.5, width: "100%", color: "var(--text-main)" }}
                  />
                </div>
                <button 
                  onClick={() => {
                    setAddStep(1);
                    setScreen("add");
                  }} 
                  className="action-btn"
                  style={{ background: "var(--primary)", border: "none", width: 44, height: 44, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center" }}
                >
                  <Plus size={20} color="#FFF" />
                </button>
              </div>

              {/* Filter Tabs */}
              <div className="section-pad" style={{ display: "flex", gap: 6, overflowX: "auto" }}>
                {["All", "Saved", "Applied", "Interview", "Offer", "Rejected"].map(tab => (
                  <button
                    key={tab}
                    onClick={() => setRecordsFilter(tab)}
                    style={{
                      border: "none",
                      padding: "6px 12px",
                      borderRadius: 20,
                      fontSize: 11.5,
                      fontWeight: 700,
                      background: recordsFilter === tab ? "var(--primary)" : "#FFF",
                      color: recordsFilter === tab ? "#FFF" : "var(--text-body)",
                      cursor: "pointer",
                      boxShadow: "var(--shadow-sm)",
                      transition: "all 0.2s"
                    }}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              {/* List of applications */}
              <div className="section-pad">
                <div className="tracker-list-grid">
                  {applications
                    .filter(app => recordsFilter === "All" || app.status === recordsFilter)
                    .filter(app => !searchQuery || app.company.toLowerCase().includes(searchQuery.toLowerCase()) || app.role.toLowerCase().includes(searchQuery.toLowerCase()))
                    .map(app => (
                      <div key={app.id} style={{ background: "white", padding: 14, borderRadius: 14, boxShadow: "var(--shadow-sm)", display: "flex", alignItems: "center", gap: 12 }}>
                        <div style={{ width: 38, height: 38, borderRadius: 10, background: "var(--border-color)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontWeight: 800, color: "var(--text-body)", flexShrink: 0 }}>
                          {app.company.charAt(0)}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <h3 style={{ fontSize: 13.5, fontWeight: 700, color: "var(--text-main)", margin: 0 }}>{app.company}</h3>
                          <p style={{ fontSize: 11.5, color: "var(--text-faint)", margin: "1px 0 0" }}>{app.role} • {app.salary}</p>
                        </div>
                        
                        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
                          {/* Dropdown status changer */}
                          <select 
                            value={app.status} 
                            onChange={(e) => {
                              const nextStatus = e.target.value;
                              setApplications(prev => prev.map(a => a.id === app.id ? { ...a, status: nextStatus } : a));
                            }}
                            style={{ 
                              border: "none", 
                              fontSize: 10.5, 
                              fontWeight: 700, 
                              borderRadius: 20, 
                              padding: "4px 8px 4px 6px",
                              outline: "none",
                              cursor: "pointer",
                              background: 
                                app.status === "Applied" ? "var(--blue-light)" :
                                app.status === "Interview" ? "var(--primary-light)" :
                                app.status === "Offer" ? "var(--green-bg)" :
                                app.status === "Rejected" ? "var(--red-bg)" : "#EEF0F5",
                              color: 
                                app.status === "Applied" ? "var(--blue-dark)" :
                                app.status === "Interview" ? "var(--primary)" :
                                app.status === "Offer" ? "var(--green)" :
                                app.status === "Rejected" ? "var(--red)" : "var(--text-body)"
                            }}
                          >
                            <option value="Saved">Saved</option>
                            <option value="Applied">Applied</option>
                            <option value="Interview">Interview</option>
                            <option value="Offer">Offer</option>
                            <option value="Rejected">Rejected</option>
                          </select>
                          <span style={{ fontSize: 9.5, color: "var(--text-faint)" }}>Logged: {app.date}</span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {/* 3. ADD APPLICATION WIZARD SCREEN */}
          {screen === "add" && (
            <div className="screen-pad-bottom">
              <div className="desktop-hero-banner" style={{ background: "var(--header-bg)", padding: "18px 20px 24px", borderBottomLeftRadius: 28, borderBottomRightRadius: 28 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <button 
                    onClick={() => setScreen("records")} 
                    style={{ background: "rgba(255,255,255,0.15)", border: "none", borderRadius: 999, width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                  >
                    <ChevronLeft size={16} color="#FFFFFF" />
                  </button>
                  <h1 style={{ fontSize: 18, fontWeight: 800, color: "#FFFFFF", margin: 0 }}>Log New Application</h1>
                </div>
              </div>

              {/* Steps Progress Header */}
              <div className="add-form-container">
              <div style={{ padding: "16px 20px 0" }}>
                <div style={{ display: "flex", gap: 8 }}>
                  {[1, 2, 3].map(step => (
                    <div key={step} style={{ flex: 1, height: 4, borderRadius: 99, background: step <= addStep ? "var(--primary)" : "var(--border-color)", transition: "background 0.3s ease" }} />
                  ))}
                </div>
                <p style={{ fontSize: 11, color: "var(--text-faint)", marginTop: 6 }}>STEP {addStep} OF 3</p>
              </div>

              {/* Form container */}
              <div style={{ padding: "12px 20px 0" }}>
                <form onSubmit={handleSaveManualRecord} style={{ background: "white", borderRadius: 20, padding: 18, boxShadow: "var(--shadow-md)" }}>
                  
                  {/* Step 1: Details */}
                  {addStep === 1 && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                      <h3 style={{ fontSize: 14, fontWeight: 800, color: "var(--text-main)" }}>Company &amp; Role Details</h3>
                      
                      <div>
                        <label style={{ fontSize: 11.5, fontWeight: 700, display: "block", marginBottom: 5 }}>Company Name *</label>
                        <input 
                          type="text" 
                          placeholder="e.g. TCS, Deloitte, Wipro" 
                          required
                          value={newApp.company}
                          onChange={(e) => setNewApp({ ...newApp, company: e.target.value })}
                          style={{ width: "100%", padding: "11px 14px", borderRadius: 10, border: "1px solid var(--border-color)", fontSize: 12.5, outline: "none" }}
                        />
                      </div>
                      
                      <div>
                        <label style={{ fontSize: 11.5, fontWeight: 700, display: "block", marginBottom: 5 }}>Job Title / Role *</label>
                        <input 
                          type="text" 
                          placeholder="e.g. Software Engineer (Fresher)" 
                          required
                          value={newApp.role}
                          onChange={(e) => setNewApp({ ...newApp, role: e.target.value })}
                          style={{ width: "100%", padding: "11px 14px", borderRadius: 10, border: "1px solid var(--border-color)", fontSize: 12.5, outline: "none" }}
                        />
                      </div>

                      <div className="two-col-auto">
                        <div>
                          <label style={{ fontSize: 11.5, fontWeight: 700, display: "block", marginBottom: 5 }}>Salary LPA</label>
                          <input 
                            type="text" 
                            placeholder="e.g. ₹4.2 LPA" 
                            value={newApp.salary}
                            onChange={(e) => setNewApp({ ...newApp, salary: e.target.value })}
                            style={{ width: "100%", padding: "11px 14px", borderRadius: 10, border: "1px solid var(--border-color)", fontSize: 12.5, outline: "none" }}
                          />
                        </div>
                        <div>
                          <label style={{ fontSize: 11.5, fontWeight: 700, display: "block", marginBottom: 5 }}>Location</label>
                          <input 
                            type="text" 
                            placeholder="e.g. Bangalore (Hybrid)" 
                            value={newApp.location}
                            onChange={(e) => setNewApp({ ...newApp, location: e.target.value })}
                            style={{ width: "100%", padding: "11px 14px", borderRadius: 10, border: "1px solid var(--border-color)", fontSize: 12.5, outline: "none" }}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Step 2: Status selection */}
                  {addStep === 2 && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      <h3 style={{ fontSize: 14, fontWeight: 800, color: "var(--text-main)" }}>Application Status</h3>
                      <p style={{ fontSize: 11.5, color: "var(--text-body)" }}>Choose current progress level:</p>
                      
                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        {["Saved", "Applied", "Interview", "Offer", "Rejected"].map(opt => (
                          <div 
                            key={opt} 
                            onClick={() => setNewApp({ ...newApp, status: opt })}
                            style={{ 
                              display: "flex", 
                              alignItems: "center", 
                              justifyContent: "space-between", 
                              padding: "11px 14px", 
                              borderRadius: 12, 
                              border: `1.5px solid ${newApp.status === opt ? "var(--primary)" : "var(--border-color)"}`, 
                              background: newApp.status === opt ? "var(--primary-light)" : "white",
                              cursor: "pointer"
                            }}
                          >
                            <span style={{ fontSize: 12.5, fontWeight: 700, color: "var(--text-main)" }}>{opt}</span>
                            <div style={{ width: 16, height: 16, borderRadius: 99, border: `2px solid ${newApp.status === opt ? "var(--primary)" : "var(--text-faint)"}`, background: newApp.status === opt ? "var(--primary)" : "transparent", display: "flex", alignItems: "center", justifyContent: "center" }}>
                              {newApp.status === opt && <Check size={10} color="white" strokeWidth={3} />}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Step 3: Resume upload/notes */}
                  {addStep === 3 && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                      <h3 style={{ fontSize: 14, fontWeight: 800, color: "var(--text-main)" }}>Resume &amp; Reference Links</h3>
                      
                      <div style={{ border: "2px dashed var(--primary)", borderRadius: 14, padding: 20, textAlign: "center", background: "var(--primary-light)" }}>
                        <UploadCloud size={24} color="var(--primary)" style={{ margin: "0 auto 6px" }} />
                        <p style={{ fontSize: 12, fontWeight: 700, color: "var(--text-main)", margin: 0 }}>Attach Applied Resume</p>
                        <p style={{ fontSize: 10, color: "var(--text-faint)", margin: "3px 0 0" }}>Automatically ties master resume configurations (PDF / ATS-friendly)</p>
                      </div>

                      <div>
                        <label style={{ fontSize: 11.5, fontWeight: 700, display: "block", marginBottom: 5 }}>Direct Job Posting URL (Optional)</label>
                        <input 
                          type="url" 
                          placeholder="e.g. tcs.com/careers/job/ninja-12" 
                          value={newApp.link}
                          onChange={(e) => setNewApp({ ...newApp, link: e.target.value })}
                          style={{ width: "100%", padding: "11px 14px", borderRadius: 10, border: "1px solid var(--border-color)", fontSize: 12.5, outline: "none" }}
                        />
                      </div>

                      <div>
                        <label style={{ fontSize: 11.5, fontWeight: 700, display: "block", marginBottom: 5 }}>Referral / Personal Notes</label>
                        <textarea 
                          placeholder="Add recruiter contact, referral details, or offline application responses here..." 
                          value={newApp.notes}
                          onChange={(e) => setNewApp({ ...newApp, notes: e.target.value })}
                          rows={3}
                          style={{ width: "100%", padding: "11px 14px", borderRadius: 10, border: "1px solid var(--border-color)", fontSize: 12.5, outline: "none", fontFamily: "inherit" }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Actions buttons */}
                  <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
                    {addStep > 1 && (
                      <button 
                        type="button" 
                        onClick={() => setAddStep(addStep - 1)}
                        style={{ flex: 1, padding: "11px 0", borderRadius: 10, border: "1px solid var(--border-color)", background: "transparent", fontSize: 12.5, fontWeight: 700, color: "var(--text-main)", cursor: "pointer" }}
                      >
                        Back
                      </button>
                    )}
                    {addStep < 3 ? (
                      <button 
                        type="button" 
                        onClick={() => setAddStep(addStep + 1)}
                        style={{ flex: 2, padding: "11px 0", borderRadius: 10, border: "none", background: "var(--primary)", fontSize: 12.5, fontWeight: 700, color: "#FFF", cursor: "pointer" }}
                      >
                        Continue
                      </button>
                    ) : (
                      <button 
                        type="submit" 
                        style={{ flex: 2, padding: "11px 0", borderRadius: 10, border: "none", background: "var(--green)", fontSize: 12.5, fontWeight: 700, color: "#FFF", cursor: "pointer" }}
                      >
                        Save Tracker
                      </button>
                    )}
                  </div>
                </form>
              </div>
              </div>
            </div>
          )}

          {/* 4. SAATHI AI MULTILINGUAL CHAT */}
          {screen === "saathi" && (
            <div className="saathi-container">
              <div className="desktop-hero-banner" style={{ background: "var(--header-bg)", padding: "max(16px, env(safe-area-inset-top, 16px)) 20px 18px", borderBottomLeftRadius: 24, borderBottomRightRadius: 24 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                  <h1 style={{ fontSize: 20, fontWeight: 800, color: "#FFFFFF", margin: 0, fontFamily: "var(--font-heading)", display: "flex", alignItems: "center", gap: 10 }}>
                    <img src="/saathi-avatar.svg" alt="Saathi AI" style={{ width: 38, height: 38, borderRadius: 999, border: "2px solid rgba(255,255,255,0.85)", background: "#008B87", flexShrink: 0 }} />
                    <span>Saathi AI</span>
                  </h1>
                  <span style={{ fontSize: 10.5, fontWeight: 700, color: "rgba(255,255,255,0.9)", background: "rgba(255,255,255,0.16)", padding: "4px 10px", borderRadius: 999 }}>
                    {profile.location || "India"}
                  </span>
                </div>
                <p style={{ fontSize: 12, color: "rgba(255,255,255,0.88)", marginTop: 4, lineHeight: 1.35 }}>
                  Choose your preferred AI chat language ({detectedLocalLang ? `${detectedLocalLang.id} prioritized for your location, ` : ""}Hindi &amp; English universal).
                </p>

                {/* Single AI Chat Language Dropdown + Auto-Speak Toggle */}
                <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <select
                    aria-label="Select AI chat language"
                    value={chatLang}
                    onChange={(e) => handleSelectChatLang(e.target.value)}
                    style={{
                      border: "1px solid rgba(255,255,255,0.45)",
                      background: "#FFFFFF",
                      color: "var(--primary)",
                      borderRadius: 999,
                      padding: "6px 14px",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                      maxWidth: "100%"
                    }}
                  >
                    {detectedLocalLang && (
                      <option value={detectedLocalLang.id} style={{ color: "#111827" }}>
                        {detectedLocalLang.label} ★ Local
                      </option>
                    )}
                    <option value="Hindi" style={{ color: "#111827" }}>हिंदी (Hindi)</option>
                    <option value="English" style={{ color: "#111827" }}>English</option>
                    {REGION_LANGUAGES.filter(r => r.id !== detectedLocalLang?.id).map(r => (
                      <option key={r.id} value={r.id} style={{ color: "#111827" }}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !autoSpeak;
                      setAutoSpeak(next);
                      if (!next && "speechSynthesis" in window) {
                        window.speechSynthesis.cancel();
                        setSpeakingMsgId(null);
                      }
                    }}
                    style={{
                      border: "1px solid rgba(255,255,255,0.45)",
                      background: autoSpeak ? "#FFFFFF" : "rgba(255,255,255,0.16)",
                      color: autoSpeak ? "var(--primary)" : "#FFFFFF",
                      borderRadius: 999,
                      padding: "6px 12px",
                      fontSize: 11.5,
                      fontWeight: 700,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                      cursor: "pointer"
                    }}
                    title="Toggle automatic Text-to-Speech for AI replies"
                  >
                    {autoSpeak ? <Volume2 size={14} /> : <VolumeX size={14} />}
                    <span>{autoSpeak ? "Voice On" : "Voice Off"}</span>
                  </button>
                </div>
              </div>

              {/* Chat Thread */}
              <div style={{ flex: 1, padding: "20px 20px 0", display: "flex", flexDirection: "column", gap: 14, overflowY: "auto" }}>
                {chatMessages.map(msg => (
                  <div key={msg.id} style={{ display: "flex", justifyContent: msg.sender === "user" ? "flex-end" : "flex-start" }}>
                    {msg.sender === "ai" && (
                      <img
                        src="/saathi-avatar.svg"
                        alt="Saathi AI"
                        style={{ width: 32, height: 32, borderRadius: 999, marginRight: 8, flexShrink: 0, border: "1.5px solid #CCF2F0", background: "#00A5AB" }}
                      />
                    )}
                    <div style={{ 
                      maxWidth: "75%", 
                      background: msg.sender === "user" ? "var(--primary)" : "linear-gradient(135deg, #009793 0%, #007F7B 100%)",
                      color: "#FFFFFF",
                      borderRadius: 20,
                      padding: "10px 16px",
                      fontSize: 12.5,
                      fontWeight: 500,
                      lineHeight: 1.45,
                      boxShadow: "0 2px 8px rgba(0, 165, 171, 0.2)"
                    }}>
                      {msg.text}

                      {msg.sender === "ai" && (
                        <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                          <button
                            type="button"
                            onClick={() => speakText(msg.text, msg.id)}
                            style={{
                              background: "rgba(255,255,255,0.18)",
                              color: "#FFFFFF",
                              border: "1px solid rgba(255,255,255,0.28)",
                              borderRadius: 999,
                              padding: "3px 9px",
                              fontSize: 10.5,
                              fontWeight: 700,
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              cursor: "pointer"
                            }}
                            title={speakingMsgId === msg.id ? "Stop speaking" : "Listen (Text-to-Speech)"}
                          >
                            {speakingMsgId === msg.id ? <VolumeX size={11} /> : <Volume2 size={11} />}
                            <span>{speakingMsgId === msg.id ? "Stop" : "Listen"}</span>
                          </button>
                        </div>
                      )}
                      
                      {msg.action && msg.jobLink && (
                        <button
                          onClick={() => handleOpenResumeBuilder(msg.jobLink)}
                          className="action-btn"
                          style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 10, padding: "8px 12px", borderRadius: 12, background: "#FFFFFF", color: "var(--primary)", border: "none", fontSize: 11, fontWeight: 700, cursor: "pointer" }}
                        >
                          <FileText size={12} /> Tailor Resume for {msg.jobLink.company}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Suggestion Chips */}
              <div style={{ padding: "14px 20px 0", display: "flex", gap: 6, flexWrap: "wrap" }}>
                {[
                  "Scan career sites now",
                  "Missing skills details",
                  "Help me write TCS Resume"
                ].map(chip => (
                  <button 
                    key={chip} 
                    onClick={() => handleSendChatMessage(chip)}
                    style={{ border: "none", background: "var(--primary-light)", color: "var(--primary)", fontSize: 11, fontWeight: 700, padding: "6px 12px", borderRadius: 20, cursor: "pointer" }}
                  >
                    {chip}
                  </button>
                ))}
              </div>

              {/* Sticky Chat Input */}
              <div className="saathi-input-wrap">
                <div style={{ background: "white", padding: "6px 6px 6px 14px", borderRadius: 99, display: "flex", alignItems: "center", gap: 10, boxShadow: "var(--shadow-lg)" }}>
                  <input 
                    type="text" 
                    placeholder={isListening ? `Listening in ${chatLang}...` : `Ask Saathi in ${chatLang}...`}
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSendChatMessage()}
                    style={{ border: "none", outline: "none", fontSize: 13, flex: 1, color: "var(--text-main)" }}
                  />
                  <button
                    type="button"
                    onClick={toggleSpeechToText}
                    title={isListening ? "Stop listening" : "Speak (Speech-to-Text)"}
                    aria-label="Speech to text"
                    style={{ width: 34, height: 34, borderRadius: 99, background: isListening ? "#FEE2E2" : "var(--border-color)", border: isListening ? "1px solid #EF4444" : "none", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                  >
                    {isListening ? <MicOff size={14} color="#DC2626" /> : <Mic size={14} color="var(--primary)" />}
                  </button>
                  <button 
                    onClick={() => handleSendChatMessage()}
                    className="action-btn"
                    style={{ width: 34, height: 34, borderRadius: 99, background: "var(--primary)", border: "none", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                  >
                    <Send size={14} color="white" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 5. MY BOARD (PROFILE & SKILLS MANAGEMENT) */}
          {screen === "board" && (
            <div className="screen-pad-bottom">
              <div className="desktop-hero-banner" style={{ background: "var(--header-bg)", padding: "18px 20px 20px", borderBottomLeftRadius: 24, borderBottomRightRadius: 24 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <button
                      type="button"
                      onClick={() => setMobileMenuOpen(true)}
                      className="desktop-hide-menu-icon"
                      aria-label="Open menu"
                      style={{ background: "transparent", border: "none", padding: 4, marginLeft: -4, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
                    >
                      <Menu size={20} color="#FFFFFF" />
                    </button>
                    <h1 style={{ fontSize: 18, fontWeight: 800, color: "#FFFFFF", margin: 0, fontFamily: "var(--font-heading)" }}>
                      My Profile Board
                    </h1>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <button
                      onClick={() => {
                        if (isLoggedIn) {
                          handleSignOut();
                        } else {
                          setAuthError("");
                          setAuthInfo("");
                          setAuthScreen("login");
                        }
                      }}
                      className="action-btn"
                      style={{ background: "rgba(255,255,255,0.18)", border: "none", borderRadius: 999, padding: "5px 12px", color: "#FFFFFF", fontSize: 11, fontWeight: 700, cursor: "pointer" }}
                    >
                      {isLoggedIn ? "Sign Out" : "Login / Register"}
                    </button>
                    <button
                      type="button"
                      aria-label="Open settings"
                      onClick={() => {
                        setSettingsForm({
                          name: profile.name || "",
                          email: profile.email || "",
                          phone: profile.phone || "",
                          location: profile.location || "",
                          degree: profile.education?.degree || "",
                          school: profile.education?.school || "",
                          year: profile.education?.year || "",
                          score: profile.education?.score || ""
                        });
                        setShowSettingsModal(true);
                      }}
                      className="action-btn"
                      style={{ background: "rgba(255,255,255,0.18)", border: "none", width: 32, height: 32, borderRadius: 999, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                    >
                      <Settings size={17} color="#FFFFFF" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Profile details card cleanly below header */}
              <div className="section-pad">
                <div style={{ background: "#FFF", borderRadius: 16, padding: 16, border: "1px solid var(--border-color)", boxShadow: "var(--shadow-sm)", display: "flex", alignItems: "center", gap: 14 }}>
                  <div style={{ width: 50, height: 50, borderRadius: 999, background: "var(--primary)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, fontWeight: 800, color: "#FFFFFF", flexShrink: 0, overflow: "hidden" }}>
                    {profile.avatar ? (
                      <img src={profile.avatar} alt={profile.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    ) : (
                      profile.name.charAt(0)
                    )}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h3 style={{ fontSize: 15.5, fontWeight: 800, color: "var(--text-main)", margin: 0, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <span>{profile.name}</span>
                      {isLoggedIn && (
                        profile.emailVerified ? (
                          <span style={{ fontSize: 10, fontWeight: 700, background: "var(--green-bg)", color: "var(--green)", padding: "2px 8px", borderRadius: 999 }}>
                            ✓ Email Verified
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={async () => {
                              setAuthForm(prev => ({ ...prev, email: profile.email }));
                              setAuthError("");
                              setAuthInfo("");
                              setVerifyCode("");
                              setAuthScreen("verify");
                              try {
                                const r = await api.resendVerification(profile.email);
                                setAuthInfo(
                                  r.emailSent
                                    ? `Verification code sent to ${profile.email}.`
                                    : r.devVerificationCode
                                    ? `Verification code: ${r.devVerificationCode} (configure RESEND_API_KEY for real email delivery)`
                                    : "Enter your 6-digit verification code."
                                );
                              } catch {
                                // ignore
                              }
                            }}
                            style={{ fontSize: 10, fontWeight: 700, background: "#FEF3C7", color: "#92400E", border: "none", padding: "2px 8px", borderRadius: 999, cursor: "pointer" }}
                          >
                            Verify Email →
                          </button>
                        )
                      )}
                    </h3>
                    <p style={{ fontSize: 11.5, color: "var(--text-faint)", margin: "2px 0 0" }}>{profile.education.degree}</p>
                    <p style={{ fontSize: 10.5, color: "var(--text-faint)", margin: "1px 0 0" }}>{profile.education.school}</p>
                  </div>
                </div>
              </div>

              <div className="board-grid">
              <div className="board-col">
              {/* Resume Skills Management Section */}
              <div className="section-pad">
                <div style={{ background: "white", borderRadius: 16, padding: 16, border: "1px solid var(--border-color)", boxShadow: "var(--shadow-sm)" }}>
                  <h3 style={{ fontSize: 14, fontWeight: 800, color: "var(--text-main)", marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
                    <Award size={16} color="var(--primary)" /> Technical Core Skills
                  </h3>
                  <p style={{ fontSize: 11, color: "var(--text-faint)", marginBottom: 12 }}>
                    Click <span style={{ color: "var(--red)", fontWeight: 700 }}>×</span> to remove a skill. Added skills dynamically increase matching score.
                  </p>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
                    {profile.skills.map(skill => (
                      <span 
                        key={skill} 
                        style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11, fontWeight: 700, background: "var(--primary-light)", color: "var(--primary)", padding: "5px 11px", borderRadius: 20 }}
                      >
                        {skill}
                        <button 
                          onClick={() => removeProfileSkill(skill)}
                          style={{ background: "none", border: "none", color: "var(--red)", fontWeight: 800, fontSize: 12, cursor: "pointer", padding: "0 2px" }}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>

                  {/* Add skill input */}
                  <div style={{ display: "flex", gap: 8 }}>
                    <input 
                      type="text" 
                      placeholder="Add custom skill (e.g. AWS, React)..." 
                      id="skillInput"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          addProfileSkill(e.target.value);
                          e.target.value = "";
                        }
                      }}
                      style={{ flex: 1, padding: "9px 12px", borderRadius: 10, border: "1px solid var(--border-color)", fontSize: 12, outline: "none" }}
                    />
                    <button 
                      onClick={() => {
                        const input = document.getElementById("skillInput");
                        if (input && input.value) {
                          addProfileSkill(input.value);
                          input.value = "";
                        }
                      }}
                      style={{ padding: "0 14px", borderRadius: 10, background: "var(--primary)", color: "#FFF", border: "none", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>

              {/* Skill Gaps & Recommended Courses */}
              <div className="section-pad">
                <h3 style={{ fontSize: 14.5, fontWeight: 800, color: "var(--text-main)", margin: "0 0 10px", fontFamily: "var(--font-heading)" }}>
                  Close Your Skill Gaps
                </h3>
                
                <div className="courses-grid">
                  {SUGGESTED_COURSES.map(course => {
                    const hasSkill = profile.skills.some(s => s.toLowerCase() === course.skill.toLowerCase());
                    return (
                      <div 
                        key={course.id}
                        className="glass-card"
                        style={{ 
                          background: "#FFFFFF", 
                          borderRadius: 16, 
                          padding: 14, 
                          border: "1px solid var(--border-color)",
                          boxShadow: "var(--shadow-sm)",
                          opacity: hasSkill ? 0.72 : 1,
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "space-between",
                          gap: 10
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <span style={{ fontSize: 10, fontWeight: 700, color: "var(--primary)", background: "var(--primary-light)", padding: "3px 8px", borderRadius: 999, display: "inline-block" }}>
                              {course.skill}
                            </span>
                            <h4 style={{ fontSize: 13, fontWeight: 700, color: "var(--text-main)", margin: "6px 0 2px", lineHeight: 1.3 }}>{course.name}</h4>
                            <p style={{ fontSize: 11, color: "var(--text-faint)", margin: 0 }}>{course.provider} • {course.meta}</p>
                          </div>
                        </div>

                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: 8, borderTop: "1px solid var(--border-color)" }}>
                          <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                            <span style={{ fontSize: 13.5, fontWeight: 800, color: "var(--text-main)" }}>{course.price}</span>
                            <span style={{ fontSize: 11, color: "var(--text-faint)", textDecoration: "line-through" }}>{course.was}</span>
                          </div>
                          
                          {hasSkill ? (
                            <span style={{ fontSize: 11, fontWeight: 700, color: "var(--green)", background: "var(--green-bg)", padding: "5px 10px", borderRadius: 999, display: "inline-flex", alignItems: "center", gap: 4 }}>
                              <CheckCircle2 size={12} /> Completed
                            </span>
                          ) : (
                            <button 
                              onClick={() => addProfileSkill(course.skill)}
                              className="action-btn"
                              style={{ border: "none", background: "var(--primary)", color: "#FFFFFF", fontSize: 11, fontWeight: 700, padding: "6px 12px", borderRadius: 999, cursor: "pointer" }}
                            >
                              + Add to Profile
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Interview Prep Mock Tests Profile Section */}
              <div className="section-pad">
                <div style={{ background: "white", borderRadius: 16, padding: 16, border: "1px solid var(--border-color)", boxShadow: "var(--shadow-sm)" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8, gap: 8, flexWrap: "wrap" }}>
                    <h3 style={{ fontSize: 14, fontWeight: 800, color: "var(--text-main)", margin: 0, display: "flex", alignItems: "center", gap: 6 }}>
                      <GraduationCap size={16} color="var(--primary)" /> Mock Test &amp; Interview Prep
                    </h3>
                    <button
                      type="button"
                      onClick={() => requireAuth(() => setShowPracticeStudio(true), "Login or create an account to start Practice Studio (40 Qs).")}
                      className="action-btn"
                      style={{ fontSize: 10.5, fontWeight: 700, color: "#FFFFFF", background: "#145943", border: "none", padding: "5px 11px", borderRadius: 999 }}
                    >
                      Full Practice Studio (40 Qs) →
                    </button>
                  </div>
                  <p style={{ fontSize: 11, color: "var(--text-faint)", marginBottom: 12 }}>
                    Pass practice MCQs with 80%+ to earn a Practice Quiz Badge (practice milestone, not a third-party certification).
                  </p>

                  <div className="tests-grid">
                    {[
                      { key: "TCS", title: "TCS Software Engineer Quiz", skill: "Java", bg: "var(--blue-light)", color: "var(--blue-dark)", sub: "Programming, OOPs & SQL" },
                      { key: "Amazon", title: "Amazon SDE-1 Practice Test", skill: "System Design", bg: "var(--primary-light)", color: "var(--primary)", sub: "DSA & System Architecture" },
                      { key: "Deloitte", title: "Deloitte Analyst Test", skill: "Power BI", bg: "var(--teal-bg)", color: "var(--teal)", sub: "SQL Queries & Excel Data" }
                    ].map(test => {
                      const hasSkill = profile.skills.some(s => s.toLowerCase() === test.skill.toLowerCase());
                      return (
                        <div key={test.key} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", borderRadius: 12, border: "1px solid var(--border-color)" }}>
                          <div>
                            <span style={{ fontSize: 9, fontWeight: 700, background: test.bg, color: test.color, padding: "2px 6px", borderRadius: 4 }}>
                              {test.skill} reward
                            </span>
                            <h4 style={{ fontSize: 12, fontWeight: 700, color: "var(--text-main)", margin: "4px 0 2px" }}>{test.title}</h4>
                            <p style={{ fontSize: 10, color: "var(--text-faint)", margin: 0 }}>{test.sub}</p>
                          </div>
                          
                          {hasSkill ? (
                            <span style={{ fontSize: 10.5, fontWeight: 700, color: "var(--green)", display: "flex", alignItems: "center", gap: 3 }}>
                              <CheckCircle2 size={12} /> Passed
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => startMockTest(test.key)}
                              className="action-btn"
                              style={{ border: "none", background: "var(--primary)", color: "#FFF", fontSize: 10.5, fontWeight: 800, padding: "6px 12px", borderRadius: 8, cursor: "pointer" }}
                            >
                              Start
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Master Profile General Sections */}
              </div>
              <div className="board-col">
              {/* Cloud Resume Storage (Cloudflare R2) */}
              <div className="section-pad">
                <div style={{ background: "white", borderRadius: 16, padding: 16, border: "1px solid var(--border-color)", boxShadow: "var(--shadow-sm)" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                    <h3 style={{ fontSize: 14, fontWeight: 800, color: "var(--text-main)", margin: 0, display: "flex", alignItems: "center", gap: 6 }}>
                      <UploadCloud size={16} color="var(--primary)" /> Master Resume (Cloudflare R2)
                    </h3>
                    <span style={{ fontSize: 10, fontWeight: 700, color: "var(--primary)", background: "var(--primary-light)", padding: "2px 8px", borderRadius: 999 }}>
                      CLOUD STORAGE
                    </span>
                  </div>
                  <p style={{ fontSize: 11, color: "var(--text-faint)", margin: "0 0 12px", lineHeight: 1.4 }}>
                    Upload your PDF or DOCX resume (max 5 MB) to Cloudflare R2 so you can access it from any device.
                  </p>

                  {profile.resumeName ? (
                    <div style={{ background: "var(--bg-phone)", border: "1px solid var(--border-color)", borderRadius: 12, padding: "10px 12px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 10 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                        <FileText size={16} color="var(--primary)" style={{ flexShrink: 0 }} />
                        <span style={{ fontSize: 12, fontWeight: 700, color: "var(--text-main)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {profile.resumeName}
                        </span>
                      </div>
                      <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const blob = await api.downloadResume();
                              const url = URL.createObjectURL(blob);
                              window.open(url, "_blank", "noopener,noreferrer");
                            } catch (err) {
                              setResumeStatusMsg(err.message);
                            }
                          }}
                          className="action-btn"
                          style={{ border: "none", background: "var(--primary)", color: "#FFFFFF", fontSize: 11, fontWeight: 700, padding: "5px 10px", borderRadius: 8 }}
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await api.deleteResume();
                              setProfile(prev => ({ ...prev, resumeKey: "", resumeName: "" }));
                              setResumeStatusMsg("Resume removed from Cloudflare R2.");
                            } catch (err) {
                              setResumeStatusMsg(err.message);
                            }
                          }}
                          className="action-btn"
                          style={{ border: "1px solid var(--border-color)", background: "#FFFFFF", color: "var(--red)", fontSize: 11, fontWeight: 700, padding: "5px 10px", borderRadius: 8 }}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ) : null}

                  <label
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                      padding: "10px 14px",
                      borderRadius: 12,
                      border: "1.5px dashed var(--primary)",
                      background: "var(--primary-light)",
                      color: "var(--primary)",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: resumeUploading ? "wait" : "pointer"
                    }}
                  >
                    <UploadCloud size={16} />
                    <span>{resumeUploading ? "Uploading to Cloudflare R2..." : profile.resumeName ? "Replace Resume (PDF / DOCX)" : "Upload Resume (PDF / DOCX)"}</span>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      disabled={resumeUploading}
                      style={{ display: "none" }}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setResumeUploading(true);
                        setResumeStatusMsg("");
                        try {
                          const res = await api.uploadResume(file);
                          setProfile(prev => ({ ...prev, resumeKey: res.resumeKey, resumeName: res.resumeName }));
                          setResumeStatusMsg(`Uploaded "${res.resumeName}" to Cloudflare R2!`);
                        } catch (err) {
                          setResumeStatusMsg(err.message);
                        } finally {
                          setResumeUploading(false);
                          e.target.value = "";
                        }
                      }}
                    />
                  </label>

                  {resumeStatusMsg && (
                    <p style={{ fontSize: 11, fontWeight: 600, color: resumeStatusMsg.startsWith("Uploaded") ? "var(--green)" : "var(--red)", margin: "8px 0 0" }}>
                      {resumeStatusMsg}
                    </p>
                  )}
                </div>
              </div>

              <div className="section-pad">
                <h3 style={{ fontSize: 14.5, fontWeight: 800, color: "var(--text-main)", margin: "0 0 10px", fontFamily: "var(--font-heading)" }}>
                  Master Profile Sections
                </h3>
                
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {[
                    {
                      label: "Education & Academy Details",
                      desc: profile.education?.degree
                        ? `${profile.education.degree}${profile.education.school ? ` (${profile.education.school})` : ""}${profile.education.score ? ` · ${profile.education.score}` : ""}`
                        : "Not added yet — click Settings to add",
                      icon: GraduationCap,
                      color: "var(--blue)"
                    },
                    {
                      label: `Academic Mini-Projects (${profile.projects?.length || 0})`,
                      desc: profile.projects?.length
                        ? profile.projects.map(p => p.title).join(", ")
                        : "No projects added yet",
                      icon: Briefcase,
                      color: "var(--primary)"
                    },
                    {
                      label: `Internship & Workspace Experience (${profile.experience?.length || 0})`,
                      desc: profile.experience?.length
                        ? profile.experience.map(e => `${e.role} at ${e.company}`).join(", ")
                        : "No experience added yet",
                      icon: Building2,
                      color: "var(--green)"
                    }
                  ].map((sec, idx) => (
                    <div key={idx} style={{ background: "white", padding: 14, borderRadius: 14, boxShadow: "var(--shadow-sm)", display: "flex", alignItems: "center", gap: 12 }}>
                      <div style={{ width: 34, height: 34, borderRadius: 10, background: "var(--border-color)", display: "flex", alignItems: "center", justifyContents: "center", flexShrink: 0 }}>
                        <sec.icon size={16} color={sec.color} style={{ margin: "0 auto" }} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <h4 style={{ fontSize: 12.5, fontWeight: 700, color: "var(--text-main)", margin: 0 }}>{sec.label}</h4>
                        <p style={{ fontSize: 10.5, color: "var(--text-faint)", margin: "2px 0 0" }}>{sec.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              </div>
              </div>
            </div>
          )}

          </div>
        </div>

        {/* ---------------------------------------------------------
            RESUME TAILORING DRAWER SCREEN
            --------------------------------------------------------- */}
        {isResumeCustomizing && activeJob && (
          <div className="fade-in overlay-drawer">
            <div className="overlay-drawer-card">
            
            {/* Header */}
            <div style={{ background: "var(--header-bg)", padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <button 
                  onClick={() => setIsResumeCustomizing(false)} 
                  style={{ background: "rgba(255,255,255,0.15)", border: "none", width: 28, height: 28, borderRadius: 999, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                >
                  <ChevronLeft size={16} color="#FFFFFF" />
                </button>
                <div style={{ color: "#FFF" }}>
                  <h2 style={{ fontSize: 14.5, fontWeight: 800, margin: 0 }}>AI Resume Tailoring</h2>
                  <p style={{ fontSize: 10.5, color: "#9299A8", margin: 0 }}>Tailoring for {activeJob.company}</p>
                </div>
              </div>

              {/* Radial Score Indicator */}
              <div style={{ display: "flex", alignItems: "center", gap: 6, background: "rgba(255,255,255,0.1)", padding: "4px 10px", borderRadius: 20 }}>
                <Sparkles size={11} color="#5EEAD4" />
                <span style={{ fontSize: 11, fontWeight: 800, color: "#FFF" }}>{activeJob.matchScore}% Match</span>
              </div>
            </div>

            {/* Selector Tabs */}
            <div style={{ display: "flex", background: "white", borderBottom: "1px solid var(--border-color)" }}>
              <button 
                onClick={() => setResumeTab("resume")}
                style={{ flex: 1, padding: "12px 0", border: "none", borderBottom: `2.5px solid ${resumeTab === "resume" ? "var(--primary)" : "transparent"}`, background: "transparent", fontSize: 12.5, fontWeight: 700, color: resumeTab === "resume" ? "var(--primary)" : "var(--text-faint)", cursor: "pointer" }}
              >
                Tailored Resume
              </button>
              <button 
                onClick={() => setResumeTab("cover")}
                style={{ flex: 1, padding: "12px 0", border: "none", borderBottom: `2.5px solid ${resumeTab === "cover" ? "var(--primary)" : "transparent"}`, background: "transparent", fontSize: 12.5, fontWeight: 700, color: resumeTab === "cover" ? "var(--primary)" : "var(--text-faint)", cursor: "pointer" }}
              >
                Cover Letter
              </button>
            </div>

            {/* Editable Content */}
            <div style={{ flex: 1, overflowY: "auto", padding: "16px 20px" }}>
              
              {/* Tab 1: Resume Tailoring Summary and preview */}
              {resumeTab === "resume" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <div style={{ background: "white", padding: 14, borderRadius: 14, border: "1px solid var(--border-color)", boxShadow: "var(--shadow-sm)" }}>
                    <h3 style={{ fontSize: 12, fontWeight: 800, color: "var(--text-main)", marginBottom: 6 }}>AI Optimized Professional Summary</h3>
                    <p style={{ fontSize: 10.5, color: "var(--text-faint)", marginBottom: 8 }}>Keyword optimized to match {activeJob.company}'s job description.</p>
                    <textarea 
                      value={resumeSummary}
                      onChange={(e) => setResumeSummary(e.target.value)}
                      rows={5}
                      style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid var(--border-color)", fontSize: 12, outline: "none", fontFamily: "inherit", lineHeight: 1.45 }}
                    />
                  </div>

                  {/* ATS Check Panel */}
                  <div style={{ background: "white", padding: 14, borderRadius: 14, border: "1px solid var(--border-color)", boxShadow: "var(--shadow-sm)" }}>
                    <h3 style={{ fontSize: 12, fontWeight: 800, color: "var(--text-main)", marginBottom: 8 }}>ATS Keyword Alignment</h3>
                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10.5, color: "var(--text-faint)" }}>
                        <span>Required JD Skills</span>
                        <span>Status</span>
                      </div>
                      
                      {activeJob.jd.skills.map(skill => {
                        const isMatch = profile.skills.some(s => s.toLowerCase() === skill.toLowerCase());
                        return (
                          <div key={skill} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11.5 }}>
                            <span style={{ fontWeight: 600 }}>{skill}</span>
                            {isMatch ? (
                              <span style={{ color: "var(--green)", fontWeight: 700, display: "flex", alignItems: "center", gap: 3 }}>
                                <Check size={12} strokeWidth={3} /> Matched
                              </span>
                            ) : (
                              <button 
                                onClick={() => addProfileSkill(skill)}
                                style={{ background: "none", border: "none", color: "var(--primary)", fontWeight: 800, fontSize: 11, cursor: "pointer" }}
                              >
                                + Add missing skill
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Tailwind preview of output */}
                  <div style={{ background: "white", padding: 14, borderRadius: 14, border: "1px solid var(--border-color)" }}>
                    <h3 style={{ fontSize: 12, fontWeight: 800, color: "var(--text-main)", marginBottom: 8 }}>Print &amp; Export Preview</h3>
                    <p style={{ fontSize: 10.5, color: "var(--text-faint)", lineHeight: 1.4 }}>
                      Exports as an ATS-compliant, single-column, standard format resume containing your tailored summary and targeted project bullets.
                    </p>
                  </div>
                </div>
              )}

              {/* Tab 2: Tailored Cover letter */}
              {resumeTab === "cover" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <div style={{ background: "white", padding: 14, borderRadius: 14, border: "1px solid var(--border-color)", boxShadow: "var(--shadow-sm)" }}>
                    <h3 style={{ fontSize: 12, fontWeight: 800, color: "var(--text-main)", marginBottom: 6 }}>Tailored Cover Letter (Editable)</h3>
                    <p style={{ fontSize: 10.5, color: "var(--text-faint)", marginBottom: 8 }}>3-paragraph direct application cover letter addressing {activeJob.company}.</p>
                    <textarea 
                      value={coverLetterText}
                      onChange={(e) => setCoverLetterText(e.target.value)}
                      rows={14}
                      style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid var(--border-color)", fontSize: 11.5, outline: "none", fontFamily: "inherit", lineHeight: 1.45 }}
                    />
                  </div>
                </div>
              )}

            </div>

            {/* Bottom Download Bar */}
            <div style={{ background: "white", padding: "14px 20px", borderTop: "1px solid var(--border-color)", display: "flex", gap: 10 }}>
              <button 
                onClick={() => setIsResumeCustomizing(false)} 
                style={{ flex: 1, padding: "12px 0", borderRadius: 10, border: "1px solid var(--border-color)", background: "transparent", color: "var(--text-main)", fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}
              >
                Cancel
              </button>
              
              <button 
                onClick={handleDownloadPDF} 
                className="action-btn"
                style={{ flex: 2, padding: "12px 0", borderRadius: 10, border: "none", background: "var(--primary)", color: "#FFF", fontSize: 12.5, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
              >
                <Download size={14} /> Download PDF Resume
              </button>
            </div>
            </div>
          </div>
        )}

        {/* ---------------------------------------------------------
            HANDOFF REDIRECT DIALOG MODAL
            --------------------------------------------------------- */}
        {showHandoffModal && handoffJob && (
          <div className="fade-in handoff-modal-backdrop" style={{ background: "rgba(10,22,40,0.6)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
            <div style={{ background: "#FFF", borderRadius: 20, padding: 20, width: "100%", maxWidth: 360, boxShadow: "var(--shadow-lg)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: "var(--green-bg)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <ShieldCheck size={20} color="var(--green)" />
                </div>
                <button onClick={() => setShowHandoffModal(false)} style={{ background: "none", border: "none", color: "var(--text-faint)", cursor: "pointer" }}>
                  <X size={18} />
                </button>
              </div>

              <h3 style={{ fontSize: 15.5, fontWeight: 800, color: "var(--text-main)", margin: 0 }}>
                Handoff to {handoffJob.company} Careers
              </h3>
              <p style={{ fontSize: 11.5, color: "var(--text-body)", margin: "6px 0 14px", lineHeight: 1.45 }}>
                We are redirecting you directly to the official job posting:
                <br />
                <code style={{ fontSize: 10.5, color: "var(--primary)", display: "block", background: "var(--primary-light)", padding: "4px 8px", borderRadius: 6, marginTop: 6, overflowX: "auto" }}>
                  {handoffJob.careerUrl}
                </code>
              </p>

              <div style={{ background: "var(--bg-phone)", borderRadius: 12, padding: 12, marginBottom: 16 }}>
                <p style={{ fontSize: 11, color: "var(--text-body)", margin: 0, display: "flex", gap: 6, alignItems: "flex-start" }}>
                  <Info size={13} style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>
                    To comply with terms of service and bypass Workday CAPTCHAs, you will upload the resume manually.
                  </span>
                </p>
              </div>

              {copiedResumeBadge && (
                <div style={{ display: "flex", alignItems: "center", gap: 6, background: "var(--green-bg)", padding: "8px 10px", borderRadius: 8, color: "var(--green)", fontSize: 11, fontWeight: 700, marginBottom: 14 }}>
                  <Check size={14} /> Resume PDF saved to downloads!
                </div>
              )}

              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <a 
                  href={`https://${handoffJob.careerUrl}`} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  onClick={() => {
                    // Log it as applied when user clicks the external link
                    setApplications(prev => prev.map(
                      app => app.company.toLowerCase() === handoffJob.company.toLowerCase() && app.role.toLowerCase() === handoffJob.role.toLowerCase() 
                        ? { ...app, status: "Applied" } 
                        : app
                    ));
                    
                    // Show confirmation
                    setCopiedResumeBadge(true);
                    setTimeout(() => {
                      setCopiedResumeBadge(false);
                      setShowHandoffModal(false);
                    }, 2500);
                  }}
                  className="action-btn"
                  style={{ width: "100%", padding: "12px 0", borderRadius: 10, background: "var(--primary)", color: "#FFF", border: "none", fontSize: 12.5, fontWeight: 800, textAlign: "center", textDecoration: "none", display: "block" }}
                >
                  Open Official Job Page
                </a>
                
                <button 
                  onClick={() => {
                    handleOpenResumeBuilder(handoffJob);
                    setShowHandoffModal(false);
                  }}
                  style={{ width: "100%", padding: "12px 0", borderRadius: 10, background: "transparent", border: "1px solid var(--border-color)", color: "var(--text-body)", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
                >
                  Edit Tailored Resume First
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ---------------------------------------------------------
            MOCK INTERVIEW TEST OVERLAY WIDGET
            --------------------------------------------------------- */}
        {activeTestKey && (
          <div className="fade-in overlay-drawer" style={{ zIndex: 95 }}>
            <div className="overlay-drawer-card">
            
            {/* Header */}
            <div style={{ background: "var(--header-bg)", padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <button 
                  type="button"
                  onClick={() => setActiveTestKey(null)} 
                  style={{ background: "rgba(255,255,255,0.15)", border: "none", width: 28, height: 28, borderRadius: 999, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                >
                  <X size={15} color="#FFFFFF" />
                </button>
                <div style={{ color: "#FFF" }}>
                  <h2 style={{ fontSize: 14, fontWeight: 800, margin: 0 }}>{MOCK_TESTS[activeTestKey].title}</h2>
                  <p style={{ fontSize: 10, color: "#9299A8", margin: 0 }}>{MOCK_TESTS[activeTestKey].subject}</p>
                </div>
              </div>
              
              <div style={{ display: "flex", alignItems: "center", gap: 5, background: "rgba(255,255,255,0.1)", padding: "4px 10px", borderRadius: 20 }}>
                <Award size={12} color="#FFD700" />
                <span style={{ fontSize: 10, fontWeight: 800, color: "#FFF" }}>Reward: {MOCK_TESTS[activeTestKey].rewardSkill} Skill</span>
              </div>
            </div>

            {/* Test Content */}
            <div style={{ flex: 1, overflowY: "auto", padding: "20px 20px" }}>
              {!testSubmitted ? (
                // Question Flow
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  
                  {/* Progress Indicators */}
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--text-faint)", marginBottom: 4 }}>
                      <span>Question {testQuestionIdx + 1} of {MOCK_TESTS[activeTestKey].questions.length}</span>
                      <span>Correct: {testCorrectCount}</span>
                    </div>
                    <div style={{ width: "100%", height: 5, background: "var(--border-color)", borderRadius: 99 }}>
                      <div style={{ height: "100%", width: `${((testQuestionIdx + 1) / MOCK_TESTS[activeTestKey].questions.length) * 100}%`, background: "var(--primary)", borderRadius: 99, transition: "width 0.25s ease" }} />
                    </div>
                  </div>

                  {/* Question box */}
                  <div style={{ background: "white", padding: 16, borderRadius: 16, boxShadow: "var(--shadow-sm)", border: "1px solid var(--border-color)" }}>
                    <p style={{ fontSize: 13.5, fontWeight: 800, color: "var(--text-main)", lineHeight: 1.45, margin: 0 }}>
                      {MOCK_TESTS[activeTestKey].questions[testQuestionIdx].question}
                    </p>
                  </div>

                  {/* Options */}
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {MOCK_TESTS[activeTestKey].questions[testQuestionIdx].options.map((opt, oIdx) => {
                      const isCorrectAnswer = oIdx === MOCK_TESTS[activeTestKey].questions[testQuestionIdx].correct;
                      const isSelected = oIdx === selectedAnswerIdx;
                      
                      let optionBg = "white";
                      let optionBorder = "var(--border-color)";
                      let optionColor = "var(--text-main)";
                      
                      if (testExplanationVisible) {
                        if (isCorrectAnswer) {
                          optionBg = "var(--green-bg)";
                          optionBorder = "var(--green)";
                          optionColor = "var(--green)";
                        } else if (isSelected) {
                          optionBg = "var(--red-bg)";
                          optionBorder = "var(--red)";
                          optionColor = "var(--red)";
                        }
                      } else if (isSelected) {
                        optionBg = "var(--primary-light)";
                        optionBorder = "var(--primary)";
                      }

                      return (
                        <button
                          key={oIdx}
                          type="button"
                          disabled={testExplanationVisible}
                          onClick={() => {
                            setSelectedAnswerIdx(oIdx);
                            setTestExplanationVisible(true);
                            if (isCorrectAnswer) {
                              setTestCorrectCount(prev => prev + 1);
                            }
                          }}
                          style={{
                            width: "100%",
                            padding: "12px 14px",
                            borderRadius: 12,
                            border: `1.5px solid ${optionBorder}`,
                            background: optionBg,
                            color: optionColor,
                            fontSize: 12.5,
                            fontWeight: 600,
                            textAlign: "left",
                            cursor: testExplanationVisible ? "default" : "pointer",
                            transition: "all 0.15s ease",
                            outline: "none"
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <span style={{ flex: 1 }}>{opt}</span>
                            {testExplanationVisible && isCorrectAnswer && <CheckCircle2 size={15} color="var(--green)" />}
                            {testExplanationVisible && isSelected && !isCorrectAnswer && <AlertCircle size={15} color="var(--red)" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Explanation panel */}
                  {testExplanationVisible && (
                    <div className="slide-up" style={{ background: "white", padding: 14, borderRadius: 14, border: "1px solid var(--border-color)", boxShadow: "var(--shadow-sm)" }}>
                      <p style={{ fontSize: 11, color: "var(--text-faint)", fontWeight: 700, textTransform: "uppercase", margin: "0 0 4px" }}>AI Explanation</p>
                      <p style={{ fontSize: 11.5, color: "var(--text-body)", lineHeight: 1.45, margin: "0 0 10px" }}>
                        {MOCK_TESTS[activeTestKey].questions[testQuestionIdx].explanation}
                      </p>
                      
                      {testQuestionIdx < MOCK_TESTS[activeTestKey].questions.length - 1 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setTestQuestionIdx(prev => prev + 1);
                            setSelectedAnswerIdx(null);
                            setTestExplanationVisible(false);
                          }}
                          className="action-btn"
                          style={{ width: "100%", padding: "10px 0", borderRadius: 10, background: "var(--primary)", color: "#FFF", border: "none", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
                        >
                          Next Question
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setTestSubmitted(true);
                            const finalScore = testCorrectCount;
                            const rewardSkill = MOCK_TESTS[activeTestKey].rewardSkill;
                            if (finalScore >= 4) {
                              addProfileSkill(rewardSkill);
                              
                              // Trigger notification
                              const rewardNotif = {
                                id: Date.now(),
                                title: `Unlocked ${rewardSkill} Skill! 🎓`,
                                body: `Congratulations! You passed the ${activeTestKey} Practice Test. '${rewardSkill}' skill has been added to your profile.`,
                                time: "Just now",
                                read: false
                              };
                              setNotifications(prev => [rewardNotif, ...prev]);
                              setActivePush(rewardNotif);
                            }
                          }}
                          className="action-btn"
                          style={{ width: "100%", padding: "10px 0", borderRadius: 10, background: "var(--green)", color: "#FFF", border: "none", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
                        >
                          Submit Test Results
                        </button>
                      )}
                    </div>
                  )}

                </div>
              ) : (
                // Results Screen
                <div className="slide-up" style={{ background: "white", padding: 20, borderRadius: 20, boxShadow: "var(--shadow-md)", textAlign: "center", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
                  <div style={{ width: 64, height: 64, borderRadius: 999, background: testCorrectCount >= 4 ? "var(--green-bg)" : "var(--red-bg)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto" }}>
                    {testCorrectCount >= 4 ? (
                      <Award size={32} color="var(--green)" />
                    ) : (
                      <AlertCircle size={32} color="var(--red)" />
                    )}
                  </div>

                  <div>
                    <h3 style={{ fontSize: 17, fontWeight: 800, color: "var(--text-main)", margin: 0 }}>
                      {testCorrectCount >= 4 ? "Test Completed Successfully! 🎉" : "Keep Practicing! 🔁"}
                    </h3>
                    <p style={{ fontSize: 12, color: "var(--text-faint)", marginTop: 4 }}>
                      You scored **{testCorrectCount} out of {MOCK_TESTS[activeTestKey].questions.length}** correct answers.
                    </p>
                  </div>

                  {testCorrectCount >= 4 ? (
                    <div style={{ background: "var(--green-bg)", borderRadius: 14, padding: "12px 14px", borderLeft: "4px solid var(--green)", textAlign: "left", width: "100%" }}>
                      <h4 style={{ fontSize: 12.5, fontWeight: 800, color: "var(--green)", margin: 0 }}>Skill Unlocked</h4>
                      <p style={{ fontSize: 11.5, color: "var(--text-body)", margin: "4px 0 0", lineHeight: 1.4 }}>
                        The **{MOCK_TESTS[activeTestKey].rewardSkill}** skill has been officially added to your Master Profile. Your matching scores have been recalculated.
                      </p>
                    </div>
                  ) : (
                    <div style={{ background: "var(--red-bg)", borderRadius: 14, padding: "12px 14px", borderLeft: "4px solid var(--red)", textAlign: "left", width: "100%" }}>
                      <h4 style={{ fontSize: 12.5, fontWeight: 800, color: "var(--red)", margin: 0 }}>Pass Criteria Not Met</h4>
                      <p style={{ fontSize: 11.5, color: "var(--text-body)", margin: "4px 0 0", lineHeight: 1.4 }}>
                        You need at least **4 out of 5 correct (80%)** to unlock the skill. Try again to boost your score!
                      </p>
                    </div>
                  )}

                  <div style={{ display: "flex", gap: 10, width: "100%", marginTop: 6 }}>
                    <button
                      type="button"
                      onClick={() => {
                        setTestQuestionIdx(0);
                        setSelectedAnswerIdx(null);
                        setTestExplanationVisible(false);
                        setTestCorrectCount(0);
                        setTestSubmitted(false);
                      }}
                      className="action-btn"
                      style={{ flex: 1, padding: "11px 0", borderRadius: 10, border: "1px solid var(--border-color)", background: "transparent", color: "var(--text-body)", fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}
                    >
                      Retake Test
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTestKey(null)}
                      className="action-btn"
                      style={{ flex: 1.5, padding: "11px 0", borderRadius: 10, border: "none", background: "var(--primary)", color: "#FFF", fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}
                    >
                      Close Prep
                    </button>
                  </div>

                </div>
              )}
            </div>

            </div>
          </div>
        )}

        {/* ---------------------------------------------------------
            APPLY & PREPARE HUB, COMPARE JOBS & AI MOCK INTERVIEW MODALS
            --------------------------------------------------------- */}
        {prepareJob && (
          <PrepareRoleModal
            job={prepareJob}
            onClose={() => setPrepareJob(null)}
            onTailorResume={(j) => handleOpenResumeBuilder(j)}
            onStartMockTest={(j) => {
              const key = j.company === "Amazon" ? "Amazon" : j.company === "Deloitte" ? "Deloitte" : "TCS";
              setActiveTestKey(key);
              setTestQuestionIdx(0);
              setSelectedAnswerIdx(null);
              setTestExplanationVisible(false);
              setTestCorrectCount(0);
              setTestSubmitted(false);
            }}
            onStartMockInterview={(j) => {
              setMockInterviewJob(j);
              setShowMockInterview(true);
            }}
            onAddSkill={(s) => addProfileSkill(s)}
            onApplyOfficial={(j) => triggerHandoff(j)}
          />
        )}

        {detailsJob && (
          <JobDetailsModal
            job={detailsJob}
            isSaved={savedJobIds.includes(detailsJob.id)}
            onToggleSave={() =>
              setSavedJobIds(prev =>
                prev.includes(detailsJob.id)
                  ? prev.filter(id => id !== detailsJob.id)
                  : [...prev, detailsJob.id]
              )
            }
            onClose={() => setDetailsJob(null)}
            onApply={(j) => {
              api.applyJob(j.id).catch(() => {});
              triggerHandoff(j);
            }}
            onSelectSimilar={(sim) => setDetailsJob(sim)}
          />
        )}

        {showCompareModal && (
          <CompareJobsModal
            jobs={computedJobs.filter(j => compareJobIds.includes(j.id))}
            onClose={() => setShowCompareModal(false)}
            onApply={(j) => triggerHandoff(j)}
          />
        )}

        {showMockInterview && (
          <MockInterviewModal
            job={mockInterviewJob}
            profile={profile}
            onClose={() => setShowMockInterview(false)}
          />
        )}

        {showCodingModal && (
          <CodingChallengeModal onClose={() => setShowCodingModal(false)} />
        )}

        {showPracticeStudio && (
          <PracticeStudio profile={profile} onExit={() => setShowPracticeStudio(false)} />
        )}

        {/* ---------------------------------------------------------
            USER LOCATION PICKER MODAL
            --------------------------------------------------------- */}
        {showLocationModal && (
          <div className="fade-in overlay-drawer" style={{ zIndex: 112 }} onClick={() => setShowLocationModal(false)}>
            <div className="overlay-drawer-card" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
              <div style={{ background: "var(--header-bg)", padding: "14px 18px", display: "flex", justifyContent: "space-between", alignItems: "center", color: "#FFFFFF" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <MapPin size={17} />
                  <h2 style={{ fontSize: 15, fontWeight: 800, margin: 0 }}>Set Your Location</h2>
                </div>
                <button onClick={() => setShowLocationModal(false)} style={{ background: "rgba(255,255,255,0.18)", border: "none", width: 28, height: 28, borderRadius: 999, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                  <X size={15} color="#FFFFFF" />
                </button>
              </div>

              <div style={{ padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
                <button
                  type="button"
                  disabled={detectingLocation}
                  onClick={async () => {
                    setDetectingLocation(true);
                    setLocationStatus("");
                    const detected = await detectLiveCityState();
                    setDetectingLocation(false);
                    if (detected) {
                      setLocationInput(detected);
                      setLocationStatus(`Detected: ${detected}`);
                    } else {
                      setLocationStatus("Could not detect location automatically. Please type your city.");
                    }
                  }}
                  className="action-btn"
                  style={{ width: "100%", padding: "10px 12px", borderRadius: 12, border: "1px solid #CCF2F0", background: "var(--primary-light)", color: "var(--primary)", fontSize: 12.5, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
                >
                  <MapPin size={14} /> {detectingLocation ? "Detecting Live Location..." : "Use My Current Live Location"}
                </button>
                {locationStatus && (
                  <div style={{ fontSize: 11, color: locationStatus.startsWith("Detected") ? "var(--green)" : "var(--red)", fontWeight: 600 }}>
                    {locationStatus}
                  </div>
                )}

                <div>
                  <label style={{ fontSize: 11.5, fontWeight: 700, color: "var(--text-body)", display: "block", marginBottom: 6 }}>
                    City &amp; State
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Ranchi, Jharkhand"
                    value={locationInput}
                    onChange={(e) => setLocationInput(e.target.value)}
                    style={{ width: "100%", padding: "10px 12px", borderRadius: 10, border: "1px solid var(--border-color)", fontSize: 13, outline: "none" }}
                  />
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {["Ranchi, Jharkhand", "Patna, Bihar", "Bangalore, Karnataka", "Hyderabad, Telangana", "Pune, Maharashtra", "Delhi NCR", "Remote (India)"].map(city => (
                    <button
                      key={city}
                      type="button"
                      onClick={() => setLocationInput(city)}
                      style={{
                        border: `1px solid ${locationInput === city ? "var(--primary)" : "var(--border-color)"}`,
                        background: locationInput === city ? "var(--primary-light)" : "#FFFFFF",
                        color: locationInput === city ? "var(--primary)" : "var(--text-body)",
                        borderRadius: 999,
                        padding: "4px 10px",
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: "pointer"
                      }}
                    >
                      {city}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    const nextLoc = locationInput.trim();
                    if (!nextLoc) return;
                    localStorage.setItem("jobsaathi_location_set", "1");
                    setProfile(prev => ({ ...prev, location: nextLoc }));
                    setShowLocationModal(false);
                    if (getAuthToken()) {
                      try {
                        await api.updateProfile({ location: nextLoc });
                      } catch {
                        // saved locally
                      }
                    }
                  }}
                  className="action-btn"
                  style={{ width: "100%", padding: "11px 0", borderRadius: 12, border: "none", background: "var(--primary)", color: "#FFFFFF", fontSize: 13, fontWeight: 800, marginTop: 4 }}
                >
                  Save Location
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ---------------------------------------------------------
            PROFILE & ACCOUNT SETTINGS MODAL
            --------------------------------------------------------- */}
        {showSettingsModal && (
          <div className="fade-in overlay-drawer" style={{ zIndex: 112 }} onClick={() => setShowSettingsModal(false)}>
            <div className="overlay-drawer-card" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
              <div style={{ background: "var(--header-bg)", padding: "14px 18px", display: "flex", justifyContent: "space-between", alignItems: "center", color: "#FFFFFF" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Settings size={17} />
                  <h2 style={{ fontSize: 15, fontWeight: 800, margin: 0 }}>Profile &amp; Account Settings</h2>
                </div>
                <button onClick={() => setShowSettingsModal(false)} style={{ background: "rgba(255,255,255,0.18)", border: "none", width: 28, height: 28, borderRadius: 999, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                  <X size={15} color="#FFFFFF" />
                </button>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const updated = {
                    ...profile,
                    name: settingsForm.name.trim() || profile.name,
                    email: settingsForm.email.trim() || profile.email,
                    phone: settingsForm.phone.trim() || profile.phone,
                    location: settingsForm.location.trim() || profile.location,
                    education: {
                      degree: settingsForm.degree.trim() || profile.education.degree,
                      school: settingsForm.school.trim() || profile.education.school,
                      year: settingsForm.year.trim() || profile.education.year,
                      score: settingsForm.score.trim() || profile.education.score
                    }
                  };
                  if (settingsForm.location.trim()) {
                    localStorage.setItem("jobsaathi_location_set", "1");
                  }
                  setProfile(updated);
                  setShowSettingsModal(false);
                  if (getAuthToken()) {
                    try {
                      await api.updateProfile({
                        name: updated.name,
                        phone: updated.phone,
                        location: updated.location,
                        education: updated.education
                      });
                    } catch {
                      // saved locally
                    }
                  }
                  setActivePush({ id: Date.now(), title: "Profile saved", body: "Your profile details are saved to your account.", time: "Just now" });
                }}
                style={{ flex: 1, overflowY: "auto", padding: 18, display: "flex", flexDirection: "column", gap: 10 }}
              >
                <div>
                  <label style={{ fontSize: 11, fontWeight: 700, color: "var(--text-body)", display: "block", marginBottom: 4 }}>Full Name</label>
                  <input type="text" required value={settingsForm.name} onChange={(e) => setSettingsForm({ ...settingsForm, name: e.target.value })} style={{ width: "100%", padding: "9px 12px", borderRadius: 10, border: "1px solid var(--border-color)", fontSize: 12.5 }} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700, color: "var(--text-body)", display: "block", marginBottom: 4 }}>Email</label>
                    <input type="email" required value={settingsForm.email} onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })} style={{ width: "100%", padding: "9px 12px", borderRadius: 10, border: "1px solid var(--border-color)", fontSize: 12.5 }} />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700, color: "var(--text-body)", display: "block", marginBottom: 4 }}>Mobile</label>
                    <input type="tel" value={settingsForm.phone} onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })} style={{ width: "100%", padding: "9px 12px", borderRadius: 10, border: "1px solid var(--border-color)", fontSize: 12.5 }} />
                  </div>
                </div>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 700, color: "var(--text-body)", display: "block", marginBottom: 4 }}>City &amp; State</label>
                  <input type="text" value={settingsForm.location} onChange={(e) => setSettingsForm({ ...settingsForm, location: e.target.value })} style={{ width: "100%", padding: "9px 12px", borderRadius: 10, border: "1px solid var(--border-color)", fontSize: 12.5 }} />
                </div>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 700, color: "var(--text-body)", display: "block", marginBottom: 4 }}>Degree</label>
                  <input type="text" value={settingsForm.degree} onChange={(e) => setSettingsForm({ ...settingsForm, degree: e.target.value })} style={{ width: "100%", padding: "9px 12px", borderRadius: 10, border: "1px solid var(--border-color)", fontSize: 12.5 }} />
                </div>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 700, color: "var(--text-body)", display: "block", marginBottom: 4 }}>College / University</label>
                  <input type="text" value={settingsForm.school} onChange={(e) => setSettingsForm({ ...settingsForm, school: e.target.value })} style={{ width: "100%", padding: "9px 12px", borderRadius: 10, border: "1px solid var(--border-color)", fontSize: 12.5 }} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700, color: "var(--text-body)", display: "block", marginBottom: 4 }}>Batch / Year</label>
                    <input type="text" value={settingsForm.year} onChange={(e) => setSettingsForm({ ...settingsForm, year: e.target.value })} style={{ width: "100%", padding: "9px 12px", borderRadius: 10, border: "1px solid var(--border-color)", fontSize: 12.5 }} />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700, color: "var(--text-body)", display: "block", marginBottom: 4 }}>CGPA / Score</label>
                    <input type="text" value={settingsForm.score} onChange={(e) => setSettingsForm({ ...settingsForm, score: e.target.value })} style={{ width: "100%", padding: "9px 12px", borderRadius: 10, border: "1px solid var(--border-color)", fontSize: 12.5 }} />
                  </div>
                </div>

                <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                  <button
                    type="button"
                    onClick={() => {
                      localStorage.removeItem("jobsaathi_location_set");
                      setProfile(DEFAULT_PROFILE);
                      setShowSettingsModal(false);
                      setActivePush({ id: Date.now(), title: "Profile reset", body: "Restored default profile.", time: "Just now" });
                    }}
                    className="action-btn"
                    style={{ flex: 1, padding: "10px 0", borderRadius: 10, border: "1px solid var(--border-color)", background: "#FFFFFF", color: "var(--text-body)", fontSize: 12, fontWeight: 700 }}
                  >
                    Reset Defaults
                  </button>
                  <button
                    type="submit"
                    className="action-btn"
                    style={{ flex: 1.5, padding: "10px 0", borderRadius: 10, border: "none", background: "var(--primary)", color: "#FFFFFF", fontSize: 12.5, fontWeight: 800 }}
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ---------------------------------------------------------
            LOGIN & CREATE ACCOUNT MODAL/PAGE (Matches User 2nd Mockup)
            --------------------------------------------------------- */}
        {authScreen && (
          <div className="fade-in overlay-drawer" style={{ zIndex: 110 }}>
            <div className="overlay-drawer-card" style={{ maxWidth: 440, background: "var(--header-bg)" }}>
              {/* Top Teal Header */}
              <div style={{ padding: "14px 18px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <button
                    onClick={() => setAuthScreen(null)}
                    style={{ background: "rgba(255,255,255,0.16)", border: "none", width: 30, height: 30, borderRadius: 999, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                    title="Close"
                  >
                    <X size={16} color="#FFFFFF" />
                  </button>
                  <img
                    src={jobSaathiLogo}
                    alt="JobSaathi"
                    style={{ height: 36, width: "auto", display: "block" }}
                  />
                </div>
                <span style={{ fontSize: 11, color: "rgba(255,255,255,0.85)", fontWeight: 600 }}>
                  {authScreen === "login" ? "Sign In" : authScreen === "register" ? "Register" : authScreen === "verify" ? "Verify Email" : authScreen === "phone" ? "Phone OTP" : "Reset Password"}
                </span>
              </div>

              {/* Curved White Body */}
              <div style={{ flex: 1, overflowY: "auto", background: "#FFFFFF", borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: "24px 22px 28px" }}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", marginBottom: 20 }}>
                  <div style={{ width: 52, height: 52, borderRadius: 16, background: "var(--primary-light)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 10 }}>
                    {authScreen === "login" ? <Briefcase size={24} color="var(--primary)" /> : authScreen === "register" ? <User size={24} color="var(--primary)" /> : authScreen === "verify" ? <ShieldCheck size={24} color="var(--primary)" /> : authScreen === "phone" ? <Phone size={24} color="var(--primary)" /> : <Lock size={24} color="var(--primary)" />}
                  </div>
                  <h2 style={{ fontSize: 21, fontWeight: 800, color: "var(--text-main)", margin: 0, fontFamily: "var(--font-heading)" }}>
                    {authScreen === "login" ? "Welcome Back!" : authScreen === "register" ? "Create Account" : authScreen === "verify" ? "Verify Your Email" : authScreen === "phone" ? "Phone OTP Login" : "Reset Password"}
                  </h2>
                  <p style={{ fontSize: 12.5, color: "var(--text-faint)", margin: "4px 0 0" }}>
                    {authScreen === "login"
                      ? "Login to your JobSaathi account"
                      : authScreen === "register"
                      ? "Join JobSaathi and find your dream job"
                      : authScreen === "verify"
                      ? `Enter the 6-digit code for ${authForm.email || profile.email}`
                      : authScreen === "phone"
                      ? "Verify with Mobile OTP (SMS / WhatsApp)"
                      : "Recover your account using a 6-digit reset code"}
                  </p>
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setAuthError("");
                    setAuthInfo("");
                    if (authScreen === "phone") {
                      setAuthLoading(true);
                      try {
                        if (phoneOtpStep === "request") {
                          const res = await api.sendPhoneOtp(authForm.phone.trim());
                          setPhoneOtpStep("verify");
                          setAuthInfo(
                            res.otpSent
                              ? `6-digit OTP sent to +${res.phone} via ${res.channel === "whatsapp" ? "WhatsApp" : "SMS"}!`
                              : res.devPhoneOtp
                              ? `OTP: ${res.devPhoneOtp} (Configure FAST2SMS_API_KEY, Twilio, or OPENWA_API_URL for live delivery)`
                              : "OTP generated."
                          );
                        } else {
                          const res = await api.verifyPhoneOtp({
                            phone: authForm.phone.trim(),
                            code: phoneOtpCode.trim(),
                            name: authForm.name.trim()
                          });
                          setAuthToken(res.token);
                          setIsLoggedIn(true);
                          if (res.user) {
                            setProfile(prev => ({
                              ...prev,
                              ...res.user,
                              skills: Array.isArray(res.user.skills) && res.user.skills.length ? res.user.skills : prev.skills
                            }));
                          }
                          setPhoneOtpStep("request");
                          setPhoneOtpCode("");
                          setAuthScreen(null);
                          setScreen("board");
                          setActivePush({ id: Date.now(), title: "Logged in via Phone OTP", body: `Welcome ${res.user?.name || "to JobSaathi"}!`, time: "Just now" });
                        }
                      } catch (err) {
                        setAuthError(err.message || "Phone OTP verification failed.");
                      } finally {
                        setAuthLoading(false);
                      }
                      return;
                    }
                    if (authScreen === "verify") {
                      setAuthLoading(true);
                      try {
                        await api.verifyEmail({
                          email: (authForm.email || profile.email).trim(),
                          code: verifyCode.trim()
                        });
                        setProfile(prev => ({ ...prev, emailVerified: true }));
                        setActivePush({
                          id: Date.now(),
                          title: "Email verified!",
                          body: "Your JobSaathi account email is now verified.",
                          time: "Just now"
                        });
                        setVerifyCode("");
                        setAuthScreen(null);
                        setScreen("board");
                      } catch (err) {
                        setAuthError(err.message || "Invalid verification code.");
                      } finally {
                        setAuthLoading(false);
                      }
                      return;
                    }
                    if (authScreen === "forgot") {
                      setAuthLoading(true);
                      try {
                        if (resetStep === "request") {
                          const res = await api.forgotPassword(authForm.email.trim());
                          setResetStep("confirm");
                          setAuthInfo(
                            res.devResetCode
                              ? `Reset code: ${res.devResetCode} (valid 15 mins)`
                              : "Reset code generated. Enter it below."
                          );
                        } else {
                          await api.resetPassword({
                            email: authForm.email.trim(),
                            resetCode: resetCode.trim(),
                            newPassword: authForm.password
                          });
                          setAuthScreen("login");
                          setResetStep("request");
                          setResetCode("");
                          setAuthInfo("Password updated! Please log in with your new password.");
                        }
                      } catch (err) {
                        setAuthError(err.message || "Could not process password reset.");
                      } finally {
                        setAuthLoading(false);
                      }
                      return;
                    }

                    if (authScreen === "register" && authForm.password !== authForm.confirmPassword) {
                      setAuthError("Passwords do not match.");
                      return;
                    }
                    setAuthLoading(true);
                    try {
                      const res = authScreen === "register"
                        ? await api.register({
                            name: authForm.name.trim(),
                            email: authForm.email.trim(),
                            phone: authForm.phone.trim(),
                            location: authForm.location.trim() || profile.location,
                            password: authForm.password
                          })
                        : await api.login({
                            email: authForm.email.trim(),
                            password: authForm.password
                          });
                      if (res.token) {
                        setAuthToken(res.token);
                        setIsLoggedIn(true);
                      }
                      if (res.user) {
                        setProfile(prev => ({
                          ...prev,
                          ...res.user,
                          skills: Array.isArray(res.user.skills) && res.user.skills.length ? res.user.skills : prev.skills
                        }));
                      }
                      if (authScreen === "register" && res.requiresVerification) {
                        setVerifyCode("");
                        setAuthScreen("verify");
                        setAuthInfo(
                          res.emailSent
                            ? `Verification code sent to ${res.user?.email}.`
                            : res.devVerificationCode
                            ? `Account created! Verification code: ${res.devVerificationCode} (add RESEND_API_KEY for real emails)`
                            : "Account created! Enter your 6-digit verification code."
                        );
                      } else {
                        setActivePush({
                          id: Date.now(),
                          title: "Logged in successfully",
                          body: `Welcome to JobSaathi, ${res.user?.name || profile.name}.`,
                          time: "Just now"
                        });
                        setAuthScreen(null);
                        setScreen("board");
                      }
                    } catch (err) {
                      const isNetworkError = err instanceof TypeError || /failed to fetch|network/i.test(err.message);
                      if (isNetworkError) {
                        setAuthError("Backend API is offline right now. Run the Cloudflare Worker (`cd worker && npm run dev`) or deploy it to log in.");
                      } else {
                        setAuthError(err.message || "Authentication failed.");
                      }
                    } finally {
                      setAuthLoading(false);
                    }
                  }}
                  style={{ display: "flex", flexDirection: "column", gap: 12 }}
                >
                  {authError && (
                    <div style={{ background: "var(--red-bg)", border: "1px solid #FECACA", color: "var(--red)", padding: "9px 12px", borderRadius: 10, fontSize: 12, fontWeight: 600 }}>
                      {authError}
                    </div>
                  )}
                  {authInfo && (
                    <div style={{ background: "var(--green-bg)", border: "1px solid #BBF7D0", color: "var(--green)", padding: "9px 12px", borderRadius: 10, fontSize: 12, fontWeight: 600 }}>
                      {authInfo}
                    </div>
                  )}
                  {authScreen === "register" && (
                    <div style={{ display: "flex", alignItems: "center", gap: 10, border: "1px solid var(--border-color)", borderRadius: 12, padding: "10px 12px", background: "#FFFFFF" }}>
                      <div style={{ width: 28, height: 28, borderRadius: 999, background: "var(--primary-light)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                        <User size={14} color="var(--primary)" />
                      </div>
                      <input
                        type="text"
                        required
                        placeholder="Full Name"
                        value={authForm.name}
                        onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                        style={{ border: "none", outline: "none", fontSize: 13, width: "100%", color: "var(--text-main)" }}
                      />
                    </div>
                  )}

                  {authScreen !== "verify" && authScreen !== "phone" && (
                  <div style={{ display: "flex", alignItems: "center", gap: 10, border: "1px solid var(--border-color)", borderRadius: 12, padding: "10px 12px", background: "#FFFFFF" }}>
                    <div style={{ width: 28, height: 28, borderRadius: 999, background: "var(--primary-light)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <Mail size={14} color="var(--primary)" />
                    </div>
                    <input
                      type="text"
                      required
                      placeholder={authScreen === "login" ? "Email Address or Mobile Number" : "Email Address"}
                      value={authForm.email}
                      onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                      style={{ border: "none", outline: "none", fontSize: 13, width: "100%", color: "var(--text-main)" }}
                    />
                  </div>
                  )}

                  {authScreen === "phone" && (
                    <>
                      <div style={{ display: "flex", alignItems: "center", gap: 10, border: "1px solid var(--border-color)", borderRadius: 12, padding: "10px 12px", background: "#FFFFFF" }}>
                        <div style={{ width: 28, height: 28, borderRadius: 999, background: "var(--primary-light)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                          <Phone size={14} color="var(--primary)" />
                        </div>
                        <input
                          type="tel"
                          required
                          placeholder="Mobile Number (e.g. 9876543210)"
                          value={authForm.phone}
                          onChange={(e) => setAuthForm({ ...authForm, phone: e.target.value })}
                          style={{ border: "none", outline: "none", fontSize: 13, width: "100%", color: "var(--text-main)" }}
                        />
                      </div>
                      {phoneOtpStep === "verify" && (
                        <div style={{ display: "flex", alignItems: "center", gap: 10, border: "1px solid var(--border-color)", borderRadius: 12, padding: "10px 12px", background: "#FFFFFF" }}>
                          <div style={{ width: 28, height: 28, borderRadius: 999, background: "var(--primary-light)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                            <ShieldCheck size={14} color="var(--primary)" />
                          </div>
                          <input
                            type="text"
                            required
                            placeholder="Enter 6-digit WhatsApp OTP"
                            value={phoneOtpCode}
                            onChange={(e) => setPhoneOtpCode(e.target.value)}
                            style={{ border: "none", outline: "none", fontSize: 13, width: "100%", color: "var(--text-main)", letterSpacing: "0.08em" }}
                          />
                        </div>
                      )}
                    </>
                  )}

                  {authScreen === "verify" && (
                    <>
                      <div style={{ display: "flex", alignItems: "center", gap: 10, border: "1px solid var(--border-color)", borderRadius: 12, padding: "10px 12px", background: "#FFFFFF" }}>
                        <div style={{ width: 28, height: 28, borderRadius: 999, background: "var(--primary-light)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                          <ShieldCheck size={14} color="var(--primary)" />
                        </div>
                        <input
                          type="text"
                          required
                          placeholder="Enter 6-digit Verification Code"
                          value={verifyCode}
                          onChange={(e) => setVerifyCode(e.target.value)}
                          style={{ border: "none", outline: "none", fontSize: 13, width: "100%", color: "var(--text-main)", letterSpacing: "0.08em" }}
                        />
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <button
                          type="button"
                          onClick={async () => {
                            setAuthError("");
                            try {
                              const r = await api.resendVerification((authForm.email || profile.email).trim());
                              setAuthInfo(
                                r.emailSent
                                  ? "New verification code sent to your email."
                                  : r.devVerificationCode
                                  ? `New verification code: ${r.devVerificationCode}`
                                  : "Verification code resent."
                              );
                            } catch (err) {
                              setAuthError(err.message);
                            }
                          }}
                          style={{ background: "none", border: "none", color: "var(--primary)", fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                        >
                          Resend Code
                        </button>
                      </div>
                    </>
                  )}

                  {authScreen === "register" && (
                    <>
                      <div style={{ display: "flex", alignItems: "center", gap: 10, border: "1px solid var(--border-color)", borderRadius: 12, padding: "10px 12px", background: "#FFFFFF" }}>
                        <div style={{ width: 28, height: 28, borderRadius: 999, background: "var(--primary-light)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                          <Phone size={14} color="var(--primary)" />
                        </div>
                        <input
                          type="tel"
                          placeholder="Mobile Number"
                          value={authForm.phone}
                          onChange={(e) => setAuthForm({ ...authForm, phone: e.target.value })}
                          style={{ border: "none", outline: "none", fontSize: 13, width: "100%", color: "var(--text-main)" }}
                        />
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: 10, border: "1px solid var(--border-color)", borderRadius: 12, padding: "10px 12px", background: "#FFFFFF" }}>
                        <div style={{ width: 28, height: 28, borderRadius: 999, background: "var(--primary-light)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                          <MapPin size={14} color="var(--primary)" />
                        </div>
                        <input
                          type="text"
                          required
                          placeholder="City, State (e.g. Ranchi, Jharkhand)"
                          value={authForm.location}
                          onChange={(e) => setAuthForm({ ...authForm, location: e.target.value })}
                          style={{ border: "none", outline: "none", fontSize: 13, width: "100%", color: "var(--text-main)" }}
                        />
                      </div>
                    </>
                  )}

                  {authScreen === "forgot" && resetStep === "confirm" && (
                    <div style={{ display: "flex", alignItems: "center", gap: 10, border: "1px solid var(--border-color)", borderRadius: 12, padding: "10px 12px", background: "#FFFFFF" }}>
                      <div style={{ width: 28, height: 28, borderRadius: 999, background: "var(--primary-light)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                        <ShieldCheck size={14} color="var(--primary)" />
                      </div>
                      <input
                        type="text"
                        required
                        placeholder="6-digit Reset Code"
                        value={resetCode}
                        onChange={(e) => setResetCode(e.target.value)}
                        style={{ border: "none", outline: "none", fontSize: 13, width: "100%", color: "var(--text-main)" }}
                      />
                    </div>
                  )}

                  {(authScreen === "login" || authScreen === "register" || (authScreen === "forgot" && resetStep === "confirm")) && (
                  <div style={{ display: "flex", alignItems: "center", gap: 10, border: "1px solid var(--border-color)", borderRadius: 12, padding: "10px 12px", background: "#FFFFFF" }}>
                    <div style={{ width: 28, height: 28, borderRadius: 999, background: "var(--primary-light)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <Lock size={14} color="var(--primary)" />
                    </div>
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      placeholder={authScreen === "forgot" ? "New Password (6+ characters)" : "Password"}
                      value={authForm.password}
                      onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                      style={{ border: "none", outline: "none", fontSize: 13, width: "100%", color: "var(--text-main)" }}
                    />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ background: "none", border: "none", cursor: "pointer", display: "flex", color: "var(--text-faint)" }}>
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  )}

                  {authScreen === "register" && (
                    <div style={{ display: "flex", alignItems: "center", gap: 10, border: "1px solid var(--border-color)", borderRadius: 12, padding: "10px 12px", background: "#FFFFFF" }}>
                      <div style={{ width: 28, height: 28, borderRadius: 999, background: "var(--primary-light)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                        <Lock size={14} color="var(--primary)" />
                      </div>
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        required
                        placeholder="Confirm Password"
                        value={authForm.confirmPassword}
                        onChange={(e) => setAuthForm({ ...authForm, confirmPassword: e.target.value })}
                        style={{ border: "none", outline: "none", fontSize: 13, width: "100%", color: "var(--text-main)" }}
                      />
                      <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} style={{ background: "none", border: "none", cursor: "pointer", display: "flex", color: "var(--text-faint)" }}>
                        {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  )}

                  {authScreen === "login" ? (
                    <div style={{ textAlign: "right" }}>
                      <button
                        type="button"
                        onClick={() => {
                          setAuthError("");
                          setAuthInfo("");
                          setResetStep("request");
                          setAuthScreen("forgot");
                        }}
                        style={{ background: "none", border: "none", color: "var(--primary)", fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                      >
                        Forgot Password?
                      </button>
                    </div>
                  ) : authScreen === "register" ? (
                    <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11.5, color: "var(--text-body)", cursor: "pointer" }}>
                      <input
                        type="checkbox"
                        checked={authForm.agree}
                        onChange={(e) => setAuthForm({ ...authForm, agree: e.target.checked })}
                        style={{ accentColor: "var(--primary)" }}
                      />
                      <span>
                        I agree to the <span style={{ color: "var(--primary)", fontWeight: 600 }}>Terms &amp; Conditions</span> and <span style={{ color: "var(--primary)", fontWeight: 600 }}>Privacy Policy</span>
                      </span>
                    </label>
                  ) : null}

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="action-btn"
                    style={{ width: "100%", padding: "12px 0", borderRadius: 12, border: "none", background: "var(--primary)", color: "#FFFFFF", fontSize: 14, fontWeight: 700, cursor: "pointer", marginTop: 4, opacity: authLoading ? 0.7 : 1 }}
                  >
                    {authLoading
                      ? "Please wait..."
                      : authScreen === "login"
                      ? "Login"
                      : authScreen === "register"
                      ? "Create Account"
                      : authScreen === "verify"
                      ? "Verify Email"
                      : authScreen === "phone"
                      ? (phoneOtpStep === "request" ? "Send OTP" : "Verify & Login")
                      : resetStep === "request"
                      ? "Send Reset Code"
                      : "Update Password"}
                  </button>
                </form>

                {(authScreen === "login" || authScreen === "register") && (
                  <div style={{ marginTop: 16 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                      <div style={{ flex: 1, height: 1, background: "var(--border-color)" }} />
                      <span style={{ fontSize: 11, color: "var(--text-faint)", fontWeight: 600 }}>Or continue with</span>
                      <div style={{ flex: 1, height: 1, background: "var(--border-color)" }} />
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                      <button
                        type="button"
                        onClick={() => {
                          window.location.href = api.getGoogleOAuthUrl();
                        }}
                        className="action-btn"
                        style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "10px 12px", borderRadius: 12, border: "1px solid var(--border-color)", background: "#FFFFFF", color: "var(--text-main)", fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}
                      >
                        <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true">
                          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
                        </svg>
                        <span>Google</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAuthError("");
                          setAuthInfo("");
                          setPhoneOtpStep("request");
                          setPhoneOtpCode("");
                          setAuthScreen("phone");
                        }}
                        className="action-btn"
                        style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 7, padding: "10px 12px", borderRadius: 12, border: "1px solid var(--border-color)", background: "#FFFFFF", color: "var(--text-main)", fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}
                      >
                        <Phone size={14} color="#0F9D58" />
                        <span>Phone OTP</span>
                      </button>
                    </div>
                  </div>
                )}

                <p style={{ textAlign: "center", fontSize: 12, color: "var(--text-body)", marginTop: 18 }}>
                  {authScreen === "login" ? "Don't have an account? " : "Already have an account? "}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError("");
                      setAuthInfo("");
                      setAuthScreen(authScreen === "login" ? "register" : "login");
                    }}
                    style={{ background: "none", border: "none", color: "var(--primary)", fontWeight: 700, cursor: "pointer", fontSize: 12 }}
                  >
                    {authScreen === "login" ? "Create Account" : "Login"}
                  </button>
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ---------------------------------------------------------
            MOBILE / TABLET SLIDE-OUT MENU DRAWER
            --------------------------------------------------------- */}
        {mobileMenuOpen && (
          <div className="fade-in mobile-drawer-backdrop" onClick={() => setMobileMenuOpen(false)}>
            <div className="mobile-drawer-panel" onClick={(e) => e.stopPropagation()}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
                <img
                  src={jobSaathiLogo}
                  alt="JobSaathi"
                  style={{ height: 36, width: "auto", display: "block" }}
                />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  style={{ background: "rgba(255,255,255,0.18)", border: "none", width: 32, height: 32, borderRadius: 999, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                >
                  <X size={16} color="#FFFFFF" />
                </button>
              </div>

              <div
                onClick={() => { setScreen("board"); setIsResumeCustomizing(false); setMobileMenuOpen(false); }}
                style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px", borderRadius: 14, background: "rgba(255,255,255,0.16)", marginBottom: 18, cursor: "pointer" }}
              >
                <div style={{ width: 40, height: 40, borderRadius: 999, background: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontWeight: 800, color: "var(--primary)", flexShrink: 0 }}>
                  {profile.name.charAt(0)}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: "#FFF", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{profile.name}</div>
                  <div style={{ fontSize: 11, color: "rgba(255,255,255,0.85)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{profile.location}</div>
                </div>
              </div>

              <nav style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
                {[
                  { id: "home", label: "Home & Matches", icon: Home },
                  { id: "records", label: "Application Tracker", icon: FileText },
                  { id: "add", label: "Log Application", icon: Plus },
                  { id: "saathi", label: "Saathi AI", icon: Bot },
                  { id: "board", label: "My Profile Board", icon: GraduationCap }
                ].map(item => {
                  const IconComp = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setIsResumeCustomizing(false);
                        if (item.id === "add") setAddStep(1);
                        setScreen(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`desktop-sidebar-btn ${screen === item.id ? "active" : ""}`}
                    >
                      <IconComp size={18} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  requireAuth(() => { setMockInterviewJob(null); setShowMockInterview(true); }, "Login or create an account to start AI Mock Interview.");
                }}
                className="desktop-sidebar-btn"
                style={{ marginBottom: 4 }}
              >
                <Mic size={18} />
                <span>AI Mock Interview</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  requireAuth(() => setShowCodingModal(true), "Login or create an account to use the Coding Compiler.");
                }}
                className="desktop-sidebar-btn"
                style={{ marginBottom: 4 }}
              >
                <Code2 size={18} />
                <span>Coding Compiler</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  requireAuth(() => setShowPracticeStudio(true), "Login or create an account to start Practice Studio (40 Qs).");
                }}
                className="desktop-sidebar-btn"
                style={{ marginBottom: 8 }}
              >
                <Award size={18} />
                <span>Practice Studio (40 Qs)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (isLoggedIn) {
                    handleSignOut();
                  } else {
                    setAuthError("");
                    setAuthInfo("");
                    setAuthScreen("login");
                  }
                }}
                className="action-btn"
                style={{ width: "100%", padding: "11px 14px", borderRadius: 12, border: "1px solid rgba(255,255,255,0.35)", background: "rgba(255,255,255,0.16)", color: "#FFFFFF", fontSize: 13, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, cursor: "pointer" }}
              >
                <LogOut size={16} />
                <span>{isLoggedIn ? "Sign Out" : "Login / Create Account"}</span>
              </button>
            </div>
          </div>
        )}

        {/* ---------------------------------------------------------
            FLOATING SAATHI AI CHAT BUTTON (Mobile)
            --------------------------------------------------------- */}
        {screen !== "saathi" && (
          <button
            onClick={() => {
              setIsResumeCustomizing(false);
              setScreen("saathi");
            }}
            className="mobile-bottom-nav action-btn"
            title="Chat with Saathi AI"
            style={{
              position: "fixed",
              bottom: 82,
              right: 16,
              width: 48,
              height: 48,
              borderRadius: 999,
              background: "var(--primary)",
              border: "none",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 6px 18px rgba(0, 169, 165, 0.38)",
              zIndex: 35
            }}
          >
            <MessageSquare size={21} color="#FFFFFF" fill="#FFFFFF" />
          </button>
        )}

        {/* ---------------------------------------------------------
            STICKY BOTTOM TAB BAR (Expand Pill Animation)
            --------------------------------------------------------- */}
        <div className="mobile-bottom-nav" style={{ position: "fixed", bottom: 10, left: "50%", transform: "translateX(-50%)", width: "calc(100% - 24px)", maxWidth: 560, alignItems: "center", justifyContent: "space-between", padding: "6px 8px", borderRadius: 999, border: "1px solid #D5EEEC", background: "#E6F7F6", boxShadow: "0 4px 18px rgba(0, 100, 98, 0.14)", zIndex: 30 }}>
          {[
            { id: "home", label: "Home", icon: Home },
            { id: "records", label: "Wishlist", icon: Heart },
            { id: "add", label: "Jobs", icon: Briefcase },
            { id: "saathi", label: "Search", icon: Search },
            { id: "board", label: "Profile", icon: User }
          ].map(tab => {
            const active = screen === tab.id;
            const IconComp = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setIsResumeCustomizing(false);
                  if (tab.id === "add") setAddStep(1);
                  setScreen(tab.id);
                }}
                className={`expand-pill-btn ${active ? "active" : ""}`}
                aria-label={tab.label}
              >
                <IconComp size={19} color={active ? "var(--primary)" : "#111827"} strokeWidth={active ? 2.4 : 1.9} />
                <span className="expand-pill-label">{tab.label}</span>
              </button>
            );
          })}
        </div>

      </div>
    </div>
  );
}
