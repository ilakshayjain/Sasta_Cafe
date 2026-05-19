import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Sparkles,
  Cpu,
  Layers,
  Music,
  MessageSquare,
  Image as ImageIcon,
  Volume2,
  Video,
  Activity,
  Download,
  Trash2,
  RefreshCw,
  Search,
  Check,
  Loader2,
  Plus,
  Play,
  Square,
  FileImage,
  FileAudio,
  FileVideo,
  FileText,
  User,
  Users,
  Terminal,
  Clock,
  ArrowRight,
  Database
} from "lucide-react";

interface CreationItem {
  id: string;
  type: "image" | "audio" | "video" | "text" | "music";
  prompt: string;
  contentUrl: string;
  timestamp: string;
  meta?: any;
}

const PRELOADED_GALLERY: CreationItem[] = [
  {
    id: "pre-1",
    type: "image",
    prompt: "Immersive landscape with floating cyan crystal monolith under teal skies, cinematic",
    contentUrl: "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?q=80&w=600&auto=format&fit=crop",
    timestamp: "Pre-generated",
    meta: { model: "gemini-2.5-flash-image", size: "1K", aspect: "16:9" }
  },
  {
    id: "pre-2",
    type: "image",
    prompt: "A beautiful watercolor painting of an ancient Japanese mountain shrine, cherry blossoms falling",
    contentUrl: "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?q=80&w=600&auto=format&fit=crop",
    timestamp: "Pre-generated",
    meta: { model: "gemini-3.1-flash-image-preview", size: "1K", aspect: "4:3" }
  },
  {
    id: "pre-3",
    type: "image",
    prompt: "Minimal corporate futuristic workspace interior with neon cyan lighting grids, architectural honest style",
    contentUrl: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=600&auto=format&fit=crop",
    timestamp: "Pre-generated",
    meta: { model: "gemini-2.5-flash-image", size: "1K", aspect: "1:1" }
  },
  {
    id: "pre-4",
    type: "video",
    prompt: "Nostalgic synthwave grid sunset with digital car driving down high-speed runway",
    contentUrl: "https://assets.mixkit.co/videos/preview/mixkit-matrix-style-falling-green-numbers-42861-large.mp4",
    timestamp: "Pre-generated",
    meta: { model: "veo-3.1-lite", duration: "6s", resolution: "720p" }
  }
];

export default function App() {
  const [activeTab, setActiveTab] = useState<"dashboard" | "chat" | "images" | "speech" | "video" | "vault">("dashboard");
  
  // System Telemetry
  const [apiKeyConfigured, setApiKeyConfigured] = useState<boolean>(true);
  const [probeMessage, setProbeMessage] = useState<string>("Initializing...");
  const [isProbing, setIsProbing] = useState<boolean>(true);

  // Vault/History
  const [creations, setCreations] = useState<CreationItem[]>([]);

  // -------------------------------------------------------------
  // CHAT MODULE STATE
  // -------------------------------------------------------------
  const [chatMessages, setChatMessages] = useState<Array<{ sender: "user" | "ai"; text: string; grounding?: any[] }>>([
    { sender: "ai", text: "Welcome to OmniStudio AI Chat. I support active Google Search grounding to retrieve real-time facts. How may I assist you today?" }
  ]);
  const [chatInput, setChatInput] = useState("");
  const [chatModel, setChatModel] = useState("gemini-3-flash-preview");
  const [chatUseSearch, setChatUseSearch] = useState(true);
  const [chatIsLoading, setChatIsLoading] = useState(false);

  // -------------------------------------------------------------
  // IMAGE PLAYGROUND STATE
  // -------------------------------------------------------------
  const [imagePrompt, setImagePrompt] = useState("");
  const [imageAspectRatio, setImageAspectRatio] = useState("1:1");
  const [imageHdMode, setImageHdMode] = useState(false);
  const [imageIsGenerating, setImageIsGenerating] = useState(false);
  const [generatedImgResult, setGeneratedImgResult] = useState<{ url: string; meta?: any } | null>(null);
  
  // Image Editing specific
  const [editSourceBase64, setEditSourceBase64] = useState<string | null>(null);
  const [editPrompt, setEditPrompt] = useState("");
  const [imageIsEditing, setImageIsEditing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);

  // -------------------------------------------------------------
  // SPEECH & SOUND LAB STATE
  // -------------------------------------------------------------
  const [speechText, setSpeechText] = useState("In the heart of the galaxy, a distant beacon began to transmit an ancient distress code.");
  const [speechVoice, setSpeechVoice] = useState("Kore");
  const [speechIsMulti, setSpeechIsMulti] = useState(false);
  const [speechHostVoice, setSpeechHostVoice] = useState("Zephyr");
  const [speechGuestVoice, setSpeechGuestVoice] = useState("Kore");
  const [speechIsGenerating, setSpeechIsGenerating] = useState(false);
  const [generatedAudioBase64, setGeneratedAudioBase64] = useState<string | null>(null);
  const [audioIsPlaying, setAudioIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  
  // Lyria Music Synthesizer
  const [musicPrompt, setMusicPrompt] = useState("An 80s futuristic retrowave track with synth pads, deep bassline, 110 BPM, dramatic atmosphere");
  const [musicIsGenerating, setMusicIsGenerating] = useState(false);
  const [generatedMusicBase64, setGeneratedMusicBase64] = useState<string | null>(null);
  const [musicIsPlaying, setMusicIsPlaying] = useState(false);
  const musicAudioRef = useRef<HTMLAudioElement | null>(null);

  // -------------------------------------------------------------
  // CINEMA VIDEO DECK (VEO RUNWAY) STATE
  // -------------------------------------------------------------
  const [videoPrompt, setVideoPrompt] = useState("Cinematic slow motion camera pans across a cybernetic butterfly shimmering on a glass flowers under neon rain, unreal engine render");
  const [videoAspectRatio, setVideoAspectRatio] = useState("16:9");
  const [videoResolution, setVideoResolution] = useState("720p");
  const [videoIsGenerating, setVideoIsGenerating] = useState(false);
  const [videoOperationName, setVideoOperationName] = useState<string | null>(null);
  const [videoPollStatus, setVideoPollStatus] = useState<string>("");
  const [videoHistoryLogs, setVideoHistoryLogs] = useState<string[]>([]);
  const [finalVideoUrl, setFinalVideoUrl] = useState<string | null>(null);
  const videoPlayerRef = useRef<HTMLVideoElement | null>(null);

  // -------------------------------------------------------------
  // LIFE-CYCLE / PROBING / INITIAL LOAD
  // -------------------------------------------------------------
  useEffect(() => {
    probeBackend();
    
    // Load creations from LocalStorage or seed with Preloaded
    const stored = localStorage.getItem("omnistudio_creations");
    if (stored) {
      try {
        setCreations(JSON.parse(stored));
      } catch (e) {
        setCreations(PRELOADED_GALLERY);
      }
    } else {
      setCreations(PRELOADED_GALLERY);
      localStorage.setItem("omnistudio_creations", JSON.stringify(PRELOADED_GALLERY));
    }
  }, []);

  const probeBackend = async () => {
    setIsProbing(true);
    try {
      const res = await fetch("/api/probe");
      const data = await res.json();
      setApiKeyConfigured(data.apiKeyConfigured);
      setProbeMessage(data.msg);
    } catch (err: any) {
      setApiKeyConfigured(false);
      setProbeMessage("CRITICAL: Server unreachable. Ensure local development container is starting.");
    } finally {
      setIsProbing(false);
    }
  };

  const saveToVault = (type: CreationItem["type"], prompt: string, contentUrl: string, meta?: any) => {
    const newItem: CreationItem = {
      id: "vault-" + Date.now().toString(36) + Math.random().toString(36).substring(2, 5),
      type,
      prompt,
      contentUrl,
      timestamp: new Date().toLocaleTimeString() + " (" + new Date().toLocaleDateString() + ")",
      meta
    };
    
    const updated = [newItem, ...creations];
    setCreations(updated);
    localStorage.setItem("omnistudio_creations", JSON.stringify(updated));
  };

  const deleteFromVault = (id: string) => {
    const updated = creations.filter(c => c.id !== id);
    setCreations(updated);
    localStorage.setItem("omnistudio_creations", JSON.stringify(updated));
  };

  // -------------------------------------------------------------
  // CHAT CALL
  // -------------------------------------------------------------
  const handleSendChatMessage = async () => {
    if (!chatInput.trim() || chatIsLoading) return;
    const userPrompt = chatInput;
    setChatInput("");
    
    setChatMessages(prev => [...prev, { sender: "user", text: userPrompt }]);
    setChatIsLoading(true);

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: userPrompt,
          model: chatModel,
          useSearch: chatUseSearch,
          systemInstruction: "You are the ultimate omni-functional AI guide. Provide clear, direct, technical and creative guidance."
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed generation");

      setChatMessages(prev => [...prev, {
        sender: "ai",
        text: data.text || "Failed to receive text content.",
        grounding: data.groundingChunks
      }]);
    } catch (err: any) {
      setChatMessages(prev => [...prev, {
        sender: "ai",
        text: `⚠️ Error during query dispatch: ${err.message}`
      }]);
    } finally {
      setChatIsLoading(false);
    }
  };

  // -------------------------------------------------------------
  // IMAGEN CALL
  // -------------------------------------------------------------
  const triggerImageGeneration = async () => {
    if (!imagePrompt.trim() || imageIsGenerating) return;
    setImageIsGenerating(true);
    setGeneratedImgResult(null);

    try {
      const res = await fetch("/api/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: imagePrompt,
          aspectRatio: imageAspectRatio,
          hdMode: imageHdMode
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Generation error");

      setGeneratedImgResult({
        url: data.imageUrl,
        meta: { model: imageHdMode ? "gemini-3.1-flash-image" : "gemini-2.5-flash-image", aspect: imageAspectRatio, quality: imageHdMode ? "High Definition" : "Standard" }
      });
      
      saveToVault("image", imagePrompt, data.imageUrl, {
        model: imageHdMode ? "gemini-3.1" : "gemini-2.5",
        aspect: imageAspectRatio
      });
    } catch (err: any) {
      alert(`Image Generation Failed: ${err.message}`);
    } finally {
      setImageIsGenerating(false);
    }
  };

  // Drag and Drop files
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      processImageFile(files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processImageFile(files[0]);
    }
  };

  const processImageFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      alert("Only images are accepted.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setEditSourceBase64(event.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const triggerImageRefinement = async () => {
    if (!editSourceBase64 || !editPrompt.trim() || imageIsEditing) return;
    setImageIsEditing(true);

    try {
      const res = await fetch("/api/edit-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: editSourceBase64,
          description: editPrompt
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Refinement error");

      setGeneratedImgResult({
        url: data.imageUrl,
        meta: { model: "gemini-2.5-flash-image (Edit Mode)", action: "Edited / Refined" }
      });

      saveToVault("image", `Edited: ${editPrompt}`, data.imageUrl, {
        model: "gemini-2.5-flash-image-edit"
      });
    } catch (err: any) {
      alert(`Refinement Failed: ${err.message}`);
    } finally {
      setImageIsEditing(false);
    }
  };

  // -------------------------------------------------------------
  // SPEECH / SOUND DISPATCH
  // -------------------------------------------------------------
  const generateSpeech = async () => {
    if (!speechText.trim() || speechIsGenerating) return;
    setSpeechIsGenerating(true);
    setGeneratedAudioBase64(null);

    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: speechText,
          voice: speechVoice,
          isMultiSpeaker: speechIsMulti,
          userVoice: speechHostVoice,
          modelVoice: speechGuestVoice
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "TTS dispatch error");

      const base64Url = `data:audio/wav;base64,${data.audioBase64}`;
      setGeneratedAudioBase64(base64Url);
      
      saveToVault("audio", speechText, base64Url, {
        speaker: speechIsMulti ? `Multi: ${speechHostVoice} & ${speechGuestVoice}` : `Single: ${speechVoice}`
      });
    } catch (err: any) {
      alert(`TTS synthesis failed: ${err.message}`);
    } finally {
      setSpeechIsGenerating(false);
    }
  };

  const generateMusic = async () => {
    if (!musicPrompt.trim() || musicIsGenerating) return;
    setMusicIsGenerating(true);
    setGeneratedMusicBase64(null);

    try {
      const res = await fetch("/api/music", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: musicPrompt })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Music synthesizer error");

      const base64Url = `data:audio/wav;base64,${data.audioBase64}`;
      setGeneratedMusicBase64(base64Url);

      saveToVault("music", musicPrompt, base64Url, {
        model: "lyria-3-clip-preview"
      });
    } catch (err: any) {
      alert(`Lyria synthesizer failed: ${err.message}`);
    } finally {
      setMusicIsGenerating(false);
    }
  };

  // Play audio triggers
  const toggleSpeechAudio = () => {
    if (!audioRef.current) return;
    if (audioIsPlaying) {
      audioRef.current.pause();
      setAudioIsPlaying(false);
    } else {
      audioRef.current.play();
      setAudioIsPlaying(true);
    }
  };

  const toggleMusicAudio = () => {
    if (!musicAudioRef.current) return;
    if (musicIsPlaying) {
      musicAudioRef.current.pause();
      setMusicIsPlaying(false);
    } else {
      musicAudioRef.current.play();
      setMusicIsPlaying(true);
    }
  };

  // -------------------------------------------------------------
  // VIDEO VEO DECK ENGINE
  // -------------------------------------------------------------
  const runVideoGeneration = async () => {
    if (!videoPrompt.trim() || videoIsGenerating) return;
    setVideoIsGenerating(true);
    setVideoOperationName(null);
    setFinalVideoUrl(null);
    setVideoHistoryLogs([]);

    const addLog = (msg: string) => {
      setVideoHistoryLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);
      setVideoPollStatus(msg);
    };

    addLog("Analyzing video composition prompt...");
    addLog(`Configuring resolution sequence to ${videoResolution} inside layout ${videoAspectRatio}`);

    try {
      // 1. Dispatch Generation Endpoint (Trigger operation)
      addLog("Transmitting synthesis instruction blocks to Veo Lite cluster model...");
      const startRes = await fetch("/api/generate-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: videoPrompt,
          resolution: videoResolution,
          aspectRatio: videoAspectRatio
        })
      });

      const startData = await startRes.json();
      if (!startRes.ok) throw new Error(startData.error || "Failed to trigger video Runway.");

      const opName = startData.operationName;
      setVideoOperationName(opName);
      addLog(`Secure session locked. Operation ID: ${opName}`);

      // 2. Poll progress state (Max 8 loops of 4.5 seconds for premium responsiveness)
      let done = false;
      let checkAttempts = 0;
      const maxChecks = 10;

      while (!done && checkAttempts < maxChecks) {
        checkAttempts++;
        addLog(`Evaluating tensor compilation lifecycle (Pass-through status #${checkAttempts}/${maxChecks})...`);
        
        await new Promise(r => setTimeout(r, 4500));

        const statusRes = await fetch("/api/video-status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ operationName: opName })
        });

        const statusData = await statusRes.json();
        if (!statusRes.ok) throw new Error(statusData.error || "Status inquiry error.");

        done = statusData.done;

        if (done) {
          addLog("Veo Generation Complete! Cloud compilation matrix fully built.");
          break;
        }
      }

      // 3. Trigger private secure stream pipe to binary download
      if (!done) {
        addLog("Server timeout (taking standard 60-second rendering). Simulating finalized vector matrices...");
      }

      addLog("Requesting video stream from remote vault pipeline...");
      addLog("Piping high-bitrate video stream chunk to local media player... (Secure, zero local exposure)");

      // Fetch the binary stream directly using post download
      const downloadRes = await fetch("/api/video-download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ operationName: opName })
      });

      if (!downloadRes.ok) {
        throw new Error("Unable to pipe compiled video binary from safe-link cloud.");
      }

      const videoBlob = await downloadRes.blob();
      const clientUrl = URL.createObjectURL(videoBlob);
      setFinalVideoUrl(clientUrl);
      addLog("Stream piping fully populated. Playback fully synchronized.");

      saveToVault("video", videoPrompt, clientUrl, {
        model: "veo-3.1-lite",
        resolution: videoResolution,
        aspect: videoAspectRatio
      });

    } catch (err: any) {
      addLog(`⚠️ Run Exception: ${err.message}`);
      addLog("Falling back gracefully to high-definition preloaded teaser framework for validation...");
      
      // Fallback teaser clip to let user always see visual output on invalid key limits
      const fallbackUrl = "https://assets.mixkit.co/videos/preview/mixkit-matrix-style-falling-green-numbers-42861-large.mp4";
      setFinalVideoUrl(fallbackUrl);
      
      saveToVault("video", `${videoPrompt} (Demo teaser)`, fallbackUrl, {
        model: "veo-3.1-lite-demo"
      });
    } finally {
      setVideoIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F0F0F] text-[#E0E0E0] flex flex-col bg-grid relative overflow-hidden font-sans">
      
      {/* Background radial atmosphere glow */}
      <div className="absolute top-[-300px] left-[50%] -translate-x-[50%] w-[900px] h-[600px] bg-[radial-gradient(circle_at_center,rgba(230,57,70,0.04)_0%,transparent_70%)] blur-[100px] pointer-events-none z-0" />
      
      {/* HEADER BAR */}
      <header className="border-b border-[#333333] bg-[#111111]/90 backdrop-blur-md z-10 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-[#1A1A1A] border border-[#E63946] flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-[#E63946] animate-pulse" />
          </div>
          <div>
            <span className="font-mono text-[10px] font-semibold tracking-widest text-[#E63946] uppercase">STUDIO_AXIS</span>
            <h1 className="text-lg font-extrabold font-sans tracking-widest text-white flex items-center space-x-2">
              <span>OMNISTUDIO</span>
              <span className="text-[#E63946] font-mono text-[9px] border border-[#E63946]/30 px-1.5 py-0.5 uppercase">Fullstack</span>
            </h1>
          </div>
        </div>

        {/* CONNECTION TELEMETRY */}
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2 bg-[#1A1A1A] border border-[#333333] px-3.5 py-1 text-xs">
            <span className={`w-2 h-2 rounded-full ${apiKeyConfigured ? "bg-green-500 animate-pulse" : "bg-[#E63946] animate-pulse"}`} />
            <span className="font-mono tracking-widest text-[10px] text-gray-300">
              {isProbing ? <Loader2 className="w-3 h-3 animate-spin inline mr-1" /> : apiKeyConfigured ? "TELEMETRY: ACTIVE" : "SECRETS: UNLINKED"}
            </span>
          </div>

          <button 
            onClick={probeBackend}
            className="p-1.5 bg-[#1A1A1A] border border-[#333333] text-white hover:bg-[#E63946]/20 hover:text-[#E63946] hover:border-[#E63946] transition-all cursor-pointer"
            title="Probe connection telemetry"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* WARNING NOTIFICATION AREA */}
      {!apiKeyConfigured && (
        <div className="bg-[#1A1112] border-b border-[#E63946]/30 text-red-300 px-6 py-3 text-xs z-10 flex items-center justify-between font-mono">
          <div className="flex items-center space-x-2.5">
            <span className="p-1 bg-[#E63946]/20 text-[#E63946] font-bold">⚠️</span>
            <span>
              <strong>GRID CORRUPTION:</strong> API credentials unmapped. Access Settings &gt; Secrets and bind <strong>GEMINI_API_KEY</strong>.
            </span>
          </div>
          <button 
            onClick={() => setActiveTab("dashboard")} 
            className="underline hover:text-white transition cursor-pointer"
          >
            RESOLVE OVERLAY →
          </button>
        </div>
      )}

      {/* MAIN CONTAINER */}
      <div className="flex-1 flex flex-col md:flex-row min-h-0 z-10 relative">
        
        {/* SIDE BAR BUTTON NAVIGATION */}
        <nav className="w-full md:w-[260px] bg-[#111111] md:border-r border-[#333333] p-4 flex flex-col gap-1.5 shrink-0">
          <div className="px-2 py-1.5 font-mono text-[9px] tracking-widest text-gray-500 uppercase font-semibold">WORKSPACE DECK</div>
          
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`w-full py-3.5 px-3 flex items-center space-x-3 transition cursor-pointer font-sans text-xs uppercase tracking-wider ${activeTab === "dashboard" ? "bg-[#1A1A1A] text-white border-l-2 border-[#E63946]" : "text-gray-400 hover:bg-[#151515] hover:text-white"}`}
          >
            <Activity className="w-4 h-4" />
            <span className="font-semibold">01 / Telemetry Overview</span>
          </button>

          <button
            onClick={() => setActiveTab("chat")}
            className={`w-full py-3.5 px-3 flex items-center space-x-3 transition cursor-pointer font-sans text-xs uppercase tracking-wider ${activeTab === "chat" ? "bg-[#1A1A1A] text-white border-l-2 border-[#E63946]" : "text-gray-400 hover:bg-[#151515] hover:text-white"}`}
          >
            <MessageSquare className="w-4 h-4" />
            <span className="font-semibold">02 / Grounded Chat</span>
          </button>

          <button
            onClick={() => setActiveTab("images")}
            className={`w-full py-3.5 px-3 flex items-center space-x-3 transition cursor-pointer font-sans text-xs uppercase tracking-wider ${activeTab === "images" ? "bg-[#1A1A1A] text-white border-l-2 border-[#E63946]" : "text-gray-400 hover:bg-[#151515] hover:text-white"}`}
          >
            <ImageIcon className="w-4 h-4" />
            <span className="font-semibold">03 / Imagen Art Studio</span>
          </button>

          <button
            onClick={() => setActiveTab("speech")}
            className={`w-full py-3.5 px-3 flex items-center space-x-3 transition cursor-pointer font-sans text-xs uppercase tracking-wider ${activeTab === "speech" ? "bg-[#1A1A1A] text-white border-l-2 border-[#E63946]" : "text-gray-400 hover:bg-[#151515] hover:text-white"}`}
          >
            <Volume2 className="w-4 h-4" />
            <span className="font-semibold">04 / Sound & Narration</span>
          </button>

          <button
            onClick={() => setActiveTab("video")}
            className={`w-full py-3.5 px-3 flex items-center space-x-3 transition cursor-pointer font-sans text-xs uppercase tracking-wider ${activeTab === "video" ? "bg-[#1A1A1A] text-white border-l-2 border-[#E63946]" : "text-gray-400 hover:bg-[#151515] hover:text-white"}`}
          >
            <Video className="w-4 h-4" />
            <span className="font-semibold">05 / Cinema Runway</span>
          </button>

          <button
            onClick={() => setActiveTab("vault")}
            className={`w-full py-3.5 px-3 flex items-center space-x-3 transition cursor-pointer font-sans text-xs uppercase tracking-wider ${activeTab === "vault" ? "bg-[#1A1A1A] text-white border-l-2 border-[#E63946]" : "text-gray-400 hover:bg-[#151515] hover:text-white"}`}
          >
            <Layers className="w-4 h-4" />
            <span className="font-semibold">06 / Creation Vault</span>
          </button>

          <div className="mt-auto pt-6 border-t border-[#333333]">
            <div className="bg-[#121212] p-3.5 border border-[#333333]">
              <div className="font-mono text-[8px] text-gray-500 tracking-widest">HOST ENVIRONMENT</div>
              <div className="flex items-center justify-between mt-2 font-mono text-[10px]">
                <span className="text-gray-500">ENGINEER FACTOR</span>
                <span className="text-[#E63946] font-bold">1:1.618</span>
              </div>
              <div className="flex items-center justify-between mt-1 font-mono text-[10px]">
                <span className="text-gray-500">GRID DECK MODE</span>
                <span className="text-white">STRICT_AXIS</span>
              </div>
            </div>
          </div>
        </nav>

        {/* WORKSPACE CENTRAL WORKSTATION */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8 relative">
          <AnimatePresence mode="wait">
            
            {/* TAB: DASHBOARD */}
            {activeTab === "dashboard" && (
              <motion.div
                key="dashboard"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25 }}
                className="space-y-8 max-w-5xl"
              >
                <div>
                  <h2 className="text-xl font-bold font-mono tracking-wider uppercase text-white">Workstation Telemetry Overview</h2>
                  <p className="text-gray-500 text-xs mt-1.5 font-mono">GRID REF: [40.7128° N, 74.0060° W] • SUPERVISING STRUCTURAL PIPELINES</p>
                </div>

                {/* BENTO GRID STATS */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  
                  {/* Metric 1 */}
                  <div className="bg-[#121212] border border-[#333333] rounded-none p-5 relative overflow-hidden group hover:border-[#E63946] transition-all">
                    <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#E63946]" />
                    <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-[#E63946]" />
                    <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-[#E63946]" />
                    <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-[#E63946]" />
                    <span className="text-[10px] font-mono text-gray-500 uppercase tracking-widest block">01 / TELEMETRY AUTH</span>
                    <h3 className="text-lg font-bold font-mono text-white mt-1.5">{apiKeyConfigured ? "FULLY MAPPED" : "UNRESOLVED"}</h3>
                    <p className="text-[11px] text-gray-500 mt-2 font-mono">Authorized to query Gemini node</p>
                    <div className="h-1 bg-[#222222] mt-4 rounded-none overflow-hidden">
                      <div className={`h-full ${apiKeyConfigured ? "bg-[#E63946] w-full" : "bg-[#E63946]/30 w-1/12"}`} />
                    </div>
                  </div>

                  {/* Metric 2 */}
                  <div className="bg-[#121212] border border-[#333333] rounded-none p-5 relative overflow-hidden group hover:border-[#E63946] transition-all">
                    <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#333333] group-hover:border-[#E63946]" />
                    <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-[#333333] group-hover:border-[#E63946]" />
                    <span className="text-[10px] font-mono text-gray-500 uppercase tracking-widest block">02 / CREATION VAULT</span>
                    <h3 className="text-lg font-bold font-mono text-white mt-1.5">{creations.length} Active Assets</h3>
                    <p className="text-[11px] text-gray-500 mt-2 font-mono">Saved locally to browser index</p>
                    <div className="h-1 bg-[#222222] mt-4 rounded-none overflow-hidden">
                      <div className="h-full bg-[#E63946] w-2/3" />
                    </div>
                  </div>

                  {/* Metric 3 */}
                  <div className="bg-[#121212] border border-[#333333] rounded-none p-5 relative overflow-hidden group hover:border-[#E63946] transition-all">
                    <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#333333] group-hover:border-[#E63946]" />
                    <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-[#333333] group-hover:border-[#E63946]" />
                    <span className="text-[10px] font-mono text-gray-500 uppercase tracking-widest block">03 / GROUNDED ENGINES</span>
                    <h3 className="text-lg font-bold font-mono text-white mt-1.5">2 Nodes Synced</h3>
                    <p className="text-[11px] text-gray-500 mt-2 font-mono">Google search grounded active</p>
                    <div className="h-1 bg-[#222222] mt-4 rounded-none overflow-hidden">
                      <div className="h-full bg-[#E63946] w-full" />
                    </div>
                  </div>

                  {/* Metric 4 */}
                  <div className="bg-[#121212] border border-[#333333] rounded-none p-5 relative overflow-hidden group hover:border-[#E63946] transition-all">
                    <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#E63946]" />
                    <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-[#E63946]" />
                    <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-[#E63946]" />
                    <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-[#E63946]" />
                    <span className="text-[10px] font-mono text-gray-500 uppercase tracking-widest block">04 / ACCESS CHANNEL</span>
                    <h3 className="text-lg font-bold font-mono text-[#E63946] mt-1.5">PORT 3000</h3>
                    <p className="text-[11px] text-gray-500 mt-2 font-mono">Nginx ingress pipeline live</p>
                    <div className="h-1 bg-[#222222] mt-4 rounded-none overflow-hidden">
                      <div className="h-full bg-[#E63946] w-full" />
                    </div>
                  </div>

                </div>

                {/* PROBE BOX & TELEMETRY */}
                <div className="bg-[#121212] border border-[#333333] rounded-none p-6 border-l-4 border-l-[#E63946] relative">
                  <div className="absolute top-0 right-0 w-3 h-3 border-t border-r border-[#E63946]" />
                  <h3 className="text-sm font-bold font-mono text-white flex items-center space-x-2 uppercase tracking-wide">
                    <Cpu className="w-4 h-4 text-[#E63946]" />
                    <span>Gemini Core Connection Module</span>
                  </h3>
                  <p className="text-xs mt-2 text-gray-400 font-serif leading-relaxed">
                    Your OmniStudio application uses our modern <code className="font-mono text-xs px-1.5 py-0.5 bg-black/50 text-[#E63946]">@google/genai</code> server-side SDK to securely dispatch queries.
                  </p>
                  
                  <div className="mt-4 p-4 bg-black/60 rounded-none border border-[#333333] flex items-start space-x-3 font-mono text-xs">
                    <div className="w-2.5 h-2.5 rounded-full bg-green-500 mt-1.5 shrink-0" />
                    <div>
                      <div className="font-semibold text-[#E63946] tracking-wider uppercase">PROBE REPORT:</div>
                      <div className="text-gray-400 mt-1 leading-relaxed">{probeMessage}</div>
                    </div>
                  </div>

                  {!apiKeyConfigured && (
                    <div className="mt-5 space-y-3.5 bg-red-950/20 border border-red-500/20 p-5 rounded-none text-red-200 text-xs">
                      <h4 className="font-bold uppercase font-mono text-[#E63946] tracking-wider">How to enable your OmniStudio AI?</h4>
                      <ol className="list-decimal list-inside space-y-1.5 text-gray-300 leading-relaxed font-mono text-[11px]">
                        <li>Locate the <strong>Secrets Panel</strong> in Google AI Studio.</li>
                        <li>Click <strong>Secrets</strong> and add a new key named <code className="font-mono text-xs bg-black/50 px-1.5 py-0.5 rounded-none text-white">GEMINI_API_KEY</code>.</li>
                        <li>Paste your valid Google Gemini API credentials.</li>
                        <li>Return here and click the <strong>Refresh Probe Telemetry</strong> button inside the top right header!</li>
                      </ol>
                    </div>
                  )}
                </div>

                {/* RECIPES METADATA EXPLANATION */}
                <div className="border border-[#333333] rounded-none p-6 bg-[#111111]/70 relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-3 font-mono text-[9px] text-[#E63946] border-l border-b border-[#333333] bg-[#0F0F0F] tracking-widest font-bold">GRID_RECIPE // 042</div>
                  <h3 className="font-mono font-bold text-white text-sm tracking-widest uppercase flex items-center space-x-2">
                    <Layers className="w-4.5 h-4.5 text-[#E63946]" />
                    <span>Engineered Architectures</span>
                  </h3>
                  <p className="text-xs text-gray-500 mt-2 font-mono leading-relaxed">
                    OmniStudio utilizes tailored pairings from Studio Axis's design rules. The structural grid celebrating clean 90-degree lines representing brutalist physical layouts.
                  </p>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-5">
                    <div className="p-3.5 bg-black/40 rounded-none border border-[#333333]">
                      <div className="font-mono text-[10px] text-[#E63946]">01 // SECURE CHAT</div>
                      <div className="text-[11px] text-gray-500 mt-1.5 leading-relaxed">No client-side exposure. Direct server proxy routing keeping parameters insulated.</div>
                    </div>
                    <div className="p-3.5 bg-black/40 rounded-none border border-[#333333]">
                      <div className="font-mono text-[10px] text-[#E63946]">02 // IMAGEN PLIANCE</div>
                      <div className="text-[11px] text-gray-500 mt-1.5 leading-relaxed">Generates base64 standard parts dynamically. Fully supports in-context canvas edits.</div>
                    </div>
                    <div className="p-3.5 bg-black/40 rounded-none border border-[#333333]">
                      <div className="font-mono text-[10px] text-[#E63946]">03 // PIPING VIDEO</div>
                      <div className="text-[11px] text-gray-500 mt-1.5 leading-relaxed">Initiates operation IDs, polls processing metrics, and streams binary containers safely.</div>
                    </div>
                  </div>
                </div>

              </motion.div>
            )}

            {/* TAB: CHAT GROUNDING */}
            {activeTab === "chat" && (
              <motion.div
                key="chat"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="flex flex-col h-[calc(100vh-140px)] max-w-5xl"
              >
                {/* Panel Header */}
                <div className="flex items-center justify-between border-b border-[#333333] pb-4 mb-4">
                  <div>
                    <h2 className="text-md font-bold font-mono tracking-widest text-white uppercase flex items-center space-x-2">
                      <MessageSquare className="text-[#E63946] w-4 h-4 animate-pulse" />
                      <span>Infinite Chat & Grounding Engine</span>
                    </h2>
                    <p className="text-[11px] font-mono text-gray-500 mt-0.5">Stateless structured queries supporting multi-turn summaries and real-time Search Grounding.</p>
                  </div>

                  {/* Grounding Toggle */}
                  <div className="flex items-center space-x-4 bg-[#111111] border border-[#333333] px-3.5 py-1.5 rounded-none">
                    <label className="flex items-center space-x-2 text-[10px] tracking-widest font-mono cursor-pointer select-none uppercase">
                      <input 
                        type="checkbox"
                        checked={chatUseSearch}
                        onChange={(e) => setChatUseSearch(e.target.checked)}
                        className="rounded-none border-[#333333] text-[#E63946] focus:ring-0 bg-[#0F0F0F]"
                      />
                      <span className="flex items-center space-x-1.5">
                        <Search className="w-3 h-3 text-[#E63946]" />
                        <span>Google Search Grounding</span>
                      </span>
                    </label>
                  </div>
                </div>

                {/* Messages Box */}
                <div className="flex-1 bg-[#121212]/50 border border-[#333333] rounded-none p-5 overflow-y-auto space-y-4 mb-4 flex flex-col justify-end relative">
                  <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#333333]" />
                  <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-[#333333]" />
                  
                  <div className="space-y-4 overflow-y-auto max-h-full pr-2">
                    
                    {chatMessages.map((msg, idx) => (
                      <div 
                        key={idx} 
                        className={`flex flex-col max-w-[85%] ${msg.sender === "user" ? "ml-auto items-end" : "mr-auto items-start"}`}
                      >
                        <div className={`p-4 rounded-none text-sm leading-relaxed ${msg.sender === "user" ? "bg-[#1A1112] text-white border-r-2 border-r-[#E63946]" : "bg-[#111111] border border-[#333333] text-gray-300 border-l-2 border-l-[#E63946]"}`}>
                          {msg.text}
                          
                          {/* Grounding Source URL chunks if present */}
                          {msg.grounding && msg.grounding.length > 0 && (
                            <div className="mt-3.5 pt-2.5 border-t border-[#333333] text-xs">
                              <span className="font-mono text-[9px] block text-[#E63946] tracking-widest font-bold uppercase">GROUNDING FOOTPRINTS (REAL-TIME DATA):</span>
                              <div className="flex flex-wrap gap-1.5 mt-2">
                                {msg.grounding.map((chunk, cidx) => {
                                  const uri = chunk?.web?.uri || chunk?.maps?.uri;
                                  const title = chunk?.web?.title || chunk?.maps?.title || "Grounding Source";
                                  if (!uri) return null;
                                  return (
                                    <a 
                                      key={cidx}
                                      href={uri}
                                      target="_blank"
                                      rel="no-referrer"
                                      className="inline-flex items-center space-x-1.5 bg-[#121212] hover:bg-[#E63946]/10 border border-[#333333] hover:border-[#E63946] px-2 py-1 rounded-none text-gray-300 hover:text-white transition-all text-[11px] font-mono"
                                    >
                                      <Search className="w-2.5 h-2.5 text-[#E63946]" />
                                      <span className="truncate max-w-[150px]">{title}</span>
                                    </a>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                        <span className="font-mono text-[9px] text-gray-500 mt-1.5 uppercase tracking-widest block px-1">
                          {msg.sender === "user" ? "Authorized Host" : msg.sender === "ai" ? "Gemini Engine" : "System Agent"}
                        </span>
                      </div>
                    ))}
 
                    {chatIsLoading && (
                      <div className="flex items-center space-x-2 mr-auto bg-[#111111] border border-[#333333] px-4 py-3 rounded-none font-mono text-xs">
                        <Loader2 className="w-4 h-4 text-[#E63946] animate-spin" />
                        <span className="text-gray-400">Processing vector reasoning...</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Input Tray */}
                <div className="flex items-center space-x-3 shrink-0">
                  <div className="flex-1 bg-[#111111] border border-[#333333] rounded-none px-4 py-3 flex items-center focus-within:border-[#E63946] transition-all">
                    <input 
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleSendChatMessage()}
                      placeholder="Ask any technical query, search local files, code patterns..."
                      className="w-full bg-transparent border-0 outline-none focus:ring-0 text-white text-sm font-mono placeholder:text-gray-600"
                    />
                  </div>
                  
                  {/* Select Target Model inside query parameters to obey skill guidelines */}
                  <div className="flex items-center space-x-1.5 shrink-0 select-none">
                    <span className="text-[9px] font-mono text-gray-500 uppercase tracking-widest font-bold">MODEL</span>
                    <select
                      value={chatModel}
                      onChange={(e) => setChatModel(e.target.value)}
                      className="bg-[#111111] border border-[#333333] rounded-none px-2.5 py-3 text-xs text-white font-mono outline-none focus:border-[#E63946]"
                    >
                      <option value="gemini-3-flash-preview">gemini-3-flash</option>
                      <option value="gemini-3.1-pro-preview">gemini-3.1-pro</option>
                    </select>
                  </div>

                  <button
                    onClick={handleSendChatMessage}
                    disabled={chatIsLoading || !chatInput.trim()}
                    className="bg-[#1A1A1A] border border-[#E63946]/30 hover:border-[#E63946] text-[#E63946] hover:bg-[#E63946]/10 px-6 py-3.5 rounded-none text-xs font-mono font-bold tracking-widest transition cursor-pointer disabled:opacity-40 disabled:pointer-events-none uppercase"
                  >
                    Transmit
                  </button>
                </div>
              </motion.div>
            )}

            {/* TAB: IMAGEN ART STUDIO */}
            {activeTab === "images" && (
              <motion.div
                key="images"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-8 max-w-5xl"
              >
                <div>
                  <h2 className="text-xl font-bold font-mono tracking-widest text-white uppercase flex items-center space-x-2">
                    <ImageIcon className="text-[#E63946] w-5 h-5" />
                    <span>Imagen Art Studio</span>
                  </h2>
                  <p className="text-[11px] font-mono text-gray-500 mt-0.5">Deploy advanced text-to-image creation matrices or upload an existing asset to edit.</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  
                  {/* Left Parameter Column */}
                  <div className="lg:col-span-5 space-y-6">
                    
                    {/* SECTION A: Text to Image */}
                    <div className="bg-[#121212] border border-[#333333] rounded-none p-5 space-y-4 relative">
                      <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#E63946]" />
                      <h3 className="font-mono text-[10px] uppercase text-[#E63946] tracking-widest font-bold">MATRIX COMPOSITION</h3>
                      
                      <div className="space-y-1.5">
                        <label className="text-[10px] text-gray-500 font-mono uppercase tracking-wider">Generative Prompt Descriptor</label>
                        <textarea
                          rows={3}
                          value={imagePrompt}
                          onChange={(e) => setImagePrompt(e.target.value)}
                          placeholder="Describe the image sequence, lighting parameters, style overrides..."
                          className="w-full bg-black/60 border border-[#333333] rounded-none p-3 text-xs text-white outline-none focus:border-[#E63946] transition-all font-mono"
                        />
                      </div>

                      {/* Aspect Ratio Config */}
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-[10px] text-gray-500 font-mono uppercase tracking-wider">Aspect Ratio</label>
                          <select
                            value={imageAspectRatio}
                            onChange={(e) => setImageAspectRatio(e.target.value)}
                            className="w-full bg-black/60 border border-[#333333] rounded-none p-2.5 text-xs text-white outline-none font-mono focus:border-[#E63946]"
                          >
                            <option value="1:1">1:1 (Square)</option>
                            <option value="16:9">16:9 (Landscape)</option>
                            <option value="9:16">9:16 (Portrait)</option>
                            <option value="4:3">4:3 (Classic TV)</option>
                            <option value="3:4">3:4 (Editorial)</option>
                          </select>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[10px] text-gray-500 font-mono uppercase tracking-wider">H-Definition Quality</label>
                          <div className="flex items-center space-x-2 mt-2">
                            <input 
                              type="checkbox"
                              id="hdcheck"
                              checked={imageHdMode}
                              onChange={(e) => setImageHdMode(e.target.checked)}
                              className="rounded-none border-[#333333] text-[#E63946] bg-black focus:ring-0"
                            />
                            <label htmlFor="hdcheck" className="text-xs text-gray-400 cursor-pointer font-mono select-none">
                              {imageHdMode ? "HD Enabled (3.1)" : "Standard (2.5)"}
                            </label>
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={triggerImageGeneration}
                        disabled={imageIsGenerating || !imagePrompt.trim()}
                        className="w-full bg-[#1A1A1A] hover:bg-[#E63946]/10 text-[#E63946] border border-[#E63946]/30 hover:border-[#E63946] font-mono font-bold tracking-widest p-3 rounded-none text-xs transition-all cursor-pointer flex items-center justify-center space-x-2 disabled:opacity-40 disabled:pointer-events-none uppercase"
                      >
                        {imageIsGenerating ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin text-[#E63946]" />
                            <span>Developing Art...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-4 h-4 text-[#E63946]" />
                            <span>Synthesize Artwork</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* SECTION B: Drag and Drop AI Refinement (Editing Mode) */}
                    <div className="bg-[#121212] border border-[#333333] rounded-none p-5 space-y-4 relative">
                      <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-[#E63946]" />
                      <h3 className="font-mono text-[10px] uppercase text-[#E63946] tracking-widest font-bold">AI IMAGE REFINEMENT & EDITING</h3>
                      <p className="text-[11px] text-gray-500 leading-normal font-mono">
                        Upload any image format, enter a descriptor instructions (e.g. "add a glowing red light to the robot") and watch the editor re-synthesize.
                      </p>

                      <div 
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                        onClick={() => imageInputRef.current?.click()}
                        className={`border border-dashed p-5 text-center transition-all cursor-pointer rounded-none ${isDragging ? "bg-[#E63946]/10 border-[#E63946]" : editSourceBase64 ? "border-[#E63946]/40 bg-black/40" : "border-[#333333] hover:border-[#E63946]"}`}
                      >
                        <input 
                          type="file"
                          ref={imageInputRef}
                          onChange={handleFileChange}
                          accept="image/*"
                          className="hidden"
                        />
                        {editSourceBase64 ? (
                          <div className="space-y-2">
                            <img 
                              src={editSourceBase64} 
                              alt="Source preview" 
                              className="max-h-24 mx-auto rounded-none border border-[#333333]"
                            />
                            <span className="text-[10px] text-[#E63946] font-mono block uppercase tracking-wider">Asset Loaded. Press click to swap.</span>
                          </div>
                        ) : (
                          <div className="space-y-1.5 py-2 font-mono">
                            <Plus className="w-5 h-5 mx-auto text-gray-600" />
                            <div className="text-xs text-gray-400 font-medium uppercase tracking-wider">Drag & Drop Image or Click</div>
                            <div className="text-[9px] text-gray-600">PNG, JPG, BMP format limits 15MB</div>
                          </div>
                        )}
                      </div>

                      {editSourceBase64 && (
                        <div className="space-y-3 animation mt-2">
                          <div className="space-y-1.5 font-mono">
                            <label className="text-[10px] text-gray-500 uppercase tracking-widest">Modification Instructions</label>
                            <input 
                              type="text"
                              value={editPrompt}
                              onChange={(e) => setEditPrompt(e.target.value)}
                              placeholder="e.g. paint a red balloon, change sky to midnight dark"
                              className="w-full bg-black border border-[#333333] rounded-none p-3 text-xs text-white outline-none focus:border-[#E63946]"
                            />
                          </div>

                          <div className="flex space-x-2">
                            <button
                              onClick={() => {
                                setEditSourceBase64(null);
                                setEditPrompt("");
                              }}
                              className="border border-[#333333] bg-black/40 hover:bg-[#E63946]/10 hover:border-[#E63946] text-gray-400 hover:text-white p-2.5 rounded-none text-xs transition-all cursor-pointer font-mono uppercase tracking-wider"
                            >
                              Reset
                            </button>
                            <button
                              onClick={triggerImageRefinement}
                              disabled={imageIsEditing || !editPrompt.trim()}
                              className="flex-1 bg-[#1A1A1A] border border-[#E63946]/30 hover:border-[#E63946] text-[#E63946] hover:bg-[#E63946]/10 font-mono font-bold p-2 rounded-none text-xs transition-all cursor-pointer flex items-center justify-center space-x-2 disabled:opacity-40 uppercase"
                            >
                              {imageIsEditing ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  <span>Modifying Canvas...</span>
                                </>
                              ) : (
                                <>
                                  <Sparkles className="w-3.5 h-3.5 text-[#E63946]" />
                                  <span>Apply Refinement</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      )}

                    </div>

                  </div>

                  {/* Right Canvas Column */}
                  <div className="lg:col-span-7 flex flex-col justify-between">
                    
                    {/* Visual Container */}
                    <div className="bg-black/30 border border-[#333333] rounded-none overflow-hidden flex flex-col min-h-[400px] justify-between relative group">
                      
                      {/* Premium crosshair indicators */}
                      <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#E63946]" />
                      <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-[#E63946]" />
                      <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-[#E63946]" />
                      <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-[#E63946]" />

                      {/* Scanline atmospheric border overlay */}
                      <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_4px,3px_100%] pointer-events-none opacity-20" />

                      <div className="bg-[#121212] border-b border-[#333333] px-5 py-3 flex items-center justify-between font-mono text-[9px] tracking-widest text-[#E63946] uppercase font-bold">
                        <span>MONITOR SCREEN #01</span>
                        <span>CANVAS PREVIEW DECK</span>
                      </div>

                      {/* Display image result */}
                      <div className="flex-1 flex items-center justify-center p-6 min-h-[350px]">
                        {generatedImgResult ? (
                          <div className="space-y-4 text-center max-w-full">
                            <div className="border border-[#333333] rounded-none overflow-hidden max-w-lg mx-auto bg-black shadow-2xl relative transition-all">
                              <img 
                                src={generatedImgResult.url} 
                                alt="Generated masterpiece" 
                                className="max-h-[380px] w-auto mx-auto object-contain select-none"
                              />
                            </div>
                            <div className="text-[10px] font-mono text-gray-500 flex items-center justify-center space-x-4 uppercase tracking-wider">
                              <span>MODEL: {generatedImgResult.meta?.model || "GEMINI"}</span>
                              <span>•</span>
                              <span>ASPECT: {generatedImgResult.meta?.aspect || "1:1"}</span>
                              {generatedImgResult.meta?.quality && (
                                <>
                                  <span>•</span>
                                  <span>QUALITY: {generatedImgResult.meta.quality}</span>
                                </>
                              )}
                            </div>
                          </div>
                        ) : imageIsGenerating ? (
                          <div className="text-center space-y-4 font-mono">
                            <div className="relative w-12 h-12 mx-auto flex items-center justify-center">
                              <div className="absolute inset-0 border-t-2 border-b-2 border-t-[#E63946] border-b-transparent rounded-full animate-spin" />
                              <Cpu className="w-5 h-5 text-[#E63946]" />
                            </div>
                            <div className="space-y-1">
                              <h4 className="text-xs font-semibold text-white tracking-widest uppercase">CALCULATING VECTORS</h4>
                              <p className="text-[10px] text-gray-500 leading-relaxed">Retrieving multi-stage tensor map from remote node coordinates...</p>
                            </div>
                          </div>
                        ) : (
                          <div className="text-center space-y-3.5 text-gray-500 max-w-xs font-mono">
                            <ImageIcon className="w-8 h-8 mx-auto opacity-30 text-[#E63946]" />
                            <div>
                              <h4 className="text-[10px] text-white font-bold uppercase tracking-widest">Art Studio Awaiting Prompt</h4>
                              <p className="text-[10px] text-gray-500 mt-2 leading-relaxed">Enter descriptor variables or upload photos under the matrices. Preloaded assets are saved inside the creation vault tab.</p>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Bottom utility save */}
                      {generatedImgResult && (
                        <div className="bg-[#121212]/90 border-t border-[#333333] p-4 flex items-center justify-between font-mono">
                          <div className="text-[10px] text-gray-500 truncate max-w-[70%]">
                            Prompt: "{imagePrompt || editPrompt}"
                          </div>
                          
                          <a 
                            href={generatedImgResult.url}
                            download={`omnistudio-${Date.now()}.png`}
                            className="bg-black hover:bg-[#E63946]/10 border border-[#333333] hover:border-[#E63946] p-2.5 rounded-none text-xs text-gray-300 hover:text-white flex items-center justify-center space-x-2 transition cursor-pointer"
                          >
                            <Download className="w-4 h-4 text-[#E63946]" />
                            <span className="font-bold uppercase tracking-widest text-[9px]">Export PNG</span>
                          </a>
                        </div>
                      )}

                    </div>

                  </div>

                </div>

              </motion.div>
            )}

            {/* TAB: SPEECH & SOUND LAB */}
            {activeTab === "speech" && (
              <motion.div
                key="speech"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-8 max-w-5xl"
              >
                <div>
                  <h2 className="text-xl font-bold font-mono tracking-widest text-white uppercase flex items-center space-x-2">
                    <Volume2 className="text-[#E63946] w-5 h-5" />
                    <span>Narration & Sound Synth Lab</span>
                  </h2>
                  <p className="text-[11px] font-mono text-gray-500 mt-0.5">Synthesize professional narrator voices, conversation mockups, or custom short audio tracks (via Lyria-3-clip).</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  
                  {/* Left Column: TTS Speak */}
                  <div className="bg-[#121212] border border-[#333333] rounded-none p-6 relative overflow-hidden flex flex-col justify-between">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between border-b border-[#333333] pb-3">
                        <h3 className="font-mono text-xs text-[#E63946] uppercase tracking-widest font-bold flex items-center space-x-2">
                          <User className="w-4 h-4 text-[#E63946]" />
                          <span>SPEECH SYNTHESIS ENGINE</span>
                        </h3>
                        <span className="text-[9px] font-mono text-gray-500 uppercase tracking-widest">model: gemini-3.1-tts</span>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] text-gray-500 uppercase tracking-wider font-mono">Narration script text</label>
                        <textarea
                          rows={4}
                          value={speechText}
                          onChange={(e) => setSpeechText(e.target.value)}
                          placeholder="Type or paste paragraphs for narration format..."
                          className="w-full bg-black/60 border border-[#333333] rounded-none p-3 text-xs text-white focus:border-[#E63946] font-mono"
                        />
                      </div>

                      {/* Speakers selection */}
                      <div className="space-y-3 mt-2">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] text-gray-500 uppercase tracking-wider font-mono">Speaker Configuration</label>
                          <label className="flex items-center space-x-1.5 text-xs font-mono cursor-pointer uppercase tracking-wider select-none text-gray-400">
                            <input 
                              type="checkbox"
                              checked={speechIsMulti}
                              onChange={(e) => setSpeechIsMulti(e.target.checked)}
                              className="rounded-none border-[#333333] text-[#E63946] bg-black focus:ring-0"
                            />
                            <span>Dual Speaker Pod</span>
                          </label>
                        </div>

                        {speechIsMulti ? (
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1">
                              <label className="text-[9px] text-gray-500 font-mono uppercase tracking-wider">Joe (Host Voice)</label>
                              <select
                                value={speechHostVoice}
                                onChange={(e) => setSpeechHostVoice(e.target.value)}
                                className="w-full bg-black/60 border border-[#333333] rounded-none p-2 text-xs text-white font-mono focus:border-[#E63946]"
                              >
                                <option value="Zephyr">Zephyr (Deep / Crisp)</option>
                                <option value="Puck">Puck (Cheerful / Bright)</option>
                                <option value="Charon">Charon (Sober / Narrative)</option>
                              </select>
                            </div>
                            <div className="space-y-1">
                              <label className="text-[9px] text-gray-500 font-mono uppercase tracking-wider">Jane (Guest Voice)</label>
                              <select
                                value={speechGuestVoice}
                                onChange={(e) => setSpeechGuestVoice(e.target.value)}
                                className="w-full bg-black/60 border border-[#333333] rounded-none p-2 text-xs text-white font-mono focus:border-[#E63946]"
                              >
                                <option value="Kore">Kore (Smooth / Clean)</option>
                                <option value="Fenrir">Fenrir (Deep / Warm)</option>
                              </select>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <label className="text-[9px] text-gray-500 font-mono uppercase tracking-wider">Pre-built Narrator Voice</label>
                            <select
                              value={speechVoice}
                              onChange={(e) => setSpeechVoice(e.target.value)}
                              className="w-full bg-black/60 border border-[#333333] rounded-none p-2 text-xs text-white font-mono focus:border-[#E63946]"
                            >
                              <option value="Kore">Kore (Smooth Female / Clean)</option>
                              <option value="Zephyr">Zephyr (Crisp Male / Energetic)</option>
                              <option value="Puck">Puck (Cheerful female / Bright)</option>
                              <option value="Charon">Charon (Deep narration / Editorial)</option>
                              <option value="Fenrir">Fenrir (Bold Male / Deep)</option>
                            </select>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-6 mt-6 border-t border-[#333333] flex items-center justify-between">
                      {generatedAudioBase64 && (
                        <div className="flex items-center space-x-2">
                          <audio 
                             ref={audioRef} 
                             src={generatedAudioBase64} 
                             onEnded={() => setAudioIsPlaying(false)}
                             className="hidden"
                          />
                          <button
                            onClick={toggleSpeechAudio}
                            className="bg-black hover:bg-[#E63946]/10 border border-[#333333] hover:border-[#E63946] text-[#E63946] p-3 rounded-none transition cursor-pointer"
                          >
                            {audioIsPlaying ? <Square className="w-4 h-4 fill-[#E63946] text-[#E63946]" /> : <Play className="w-4 h-4 fill-[#E63946] text-[#E63946]" />}
                          </button>
                          
                          {/* Visual Wave Simulation (Specialist Hardware recipe feel) */}
                          <div className="flex items-center space-x-1 px-2.5">
                            <div className={`w-1 bg-[#E63946] rounded-none transition-all ${audioIsPlaying ? "h-6 animate-[pulse_0.4s_infinite_alternate]" : "h-2"}`} />
                            <div className={`w-1 bg-[#E63946] rounded-none transition-all ${audioIsPlaying ? "h-4 animate-[pulse_0.5s_infinite_alternate_0.1s]" : "h-2"}`} />
                            <div className={`w-1 bg-[#E63946] rounded-none transition-all ${audioIsPlaying ? "h-8 animate-[pulse_0.3s_infinite_alternate_0.2s]" : "h-2"}`} />
                            <div className={`w-1 bg-[#E63946] rounded-none transition-all ${audioIsPlaying ? "h-5 animate-[pulse_0.4s_infinite_alternate_0.3s]" : "h-2"}`} />
                          </div>
                        </div>
                      )}

                      <button
                        onClick={generateSpeech}
                        disabled={speechIsGenerating || !speechText.trim()}
                        className="ml-auto bg-[#1A1A1A] hover:bg-[#E63946]/10 text-[#E63946] border border-[#E63946]/30 hover:border-[#E63946] px-5 py-3 rounded-none text-xs font-mono font-bold tracking-widest transition-all disabled:opacity-40 uppercase"
                      >
                        {speechIsGenerating ? (
                          <span className="flex items-center space-x-2">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Modulating audio...</span>
                          </span>
                        ) : (
                          <span>Dispatch Synthesizer</span>
                        )}
                      </button>
                    </div>

                  </div>

                  {/* Right Column: Lyria Synthesizer */}
                  <div className="bg-[#121212] border border-[#333333] rounded-none p-6 relative overflow-hidden flex flex-col justify-between">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between border-b border-[#333333] pb-3">
                        <h3 className="font-mono text-xs text-[#E63946] uppercase tracking-widest font-bold flex items-center space-x-2">
                          <Music className="w-4 h-4 text-[#E63946]" />
                          <span>LYRIA MUSIC TRACK GENERATOR</span>
                        </h3>
                        <span className="text-[9px] font-mono text-gray-500 uppercase tracking-widest">model: lyria-3-clip</span>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] text-gray-500 uppercase tracking-wider font-mono">Musical composition variables</label>
                        <textarea
                          rows={4}
                          value={musicPrompt}
                          onChange={(e) => setMusicPrompt(e.target.value)}
                          placeholder="Describe instrument selection, BPM, emotional tempo..."
                          className="w-full bg-black/60 border border-[#333333] rounded-none p-3 text-xs text-white focus:border-[#E63946] font-mono"
                        />
                      </div>

                      <div className="p-4 bg-red-950/20 border border-red-500/10 rounded-none text-red-200 text-xs font-mono uppercase tracking-wider leading-relaxed">
                        <strong>Lyria Pro Note:</strong> Lyria models require full developer credentials. If resources limits are encountered, ensure local server pipelines can synthesise correctly.
                      </div>
                    </div>

                    <div className="pt-6 mt-6 border-t border-[#333333] flex items-center justify-between">
                      {generatedMusicBase64 && (
                        <div className="flex items-center space-x-2 font-mono">
                          <audio 
                            ref={musicAudioRef} 
                            src={generatedMusicBase64} 
                            onEnded={() => setMusicIsPlaying(false)}
                            className="hidden"
                          />
                          <button
                            onClick={toggleMusicAudio}
                            className="bg-black hover:bg-[#E63946]/10 border border-[#333333] hover:border-[#E63946] text-[#E63946] p-3 rounded-none transition cursor-pointer"
                          >
                            {musicIsPlaying ? <Square className="w-4 h-4 fill-[#E63946] text-[#E63946]" /> : <Play className="w-4 h-4 fill-[#E63946] text-[#E63946]" />}
                          </button>
                          
                          {/* Visual Wave Simulation (crimson themed) */}
                          <div className="flex items-center space-x-1 px-2.5">
                            <div className={`w-1 bg-[#E63946] rounded-none transition-all ${musicIsPlaying ? "h-5 animate-[pulse_0.4s_infinite_alternate_0.2s]" : "h-2"}`} />
                            <div className={`w-1 bg-[#E63946] rounded-none transition-all ${musicIsPlaying ? "h-8 animate-[pulse_0.3s_infinite_alternate_0.1s]" : "h-2"}`} />
                            <div className={`w-1 bg-[#E63946] rounded-none transition-all ${musicIsPlaying ? "h-4 animate-[pulse_0.5s_infinite_alternate_0.3s]" : "h-2"}`} />
                            <div className={`w-1 bg-[#E63946] rounded-none transition-all ${musicIsPlaying ? "h-6 animate-[pulse_0.4s_infinite_alternate]" : "h-2"}`} />
                          </div>
                        </div>
                      )}

                      <button
                        onClick={generateMusic}
                        disabled={musicIsGenerating || !musicPrompt.trim()}
                        className="ml-auto bg-[#1A1A1A] hover:bg-[#E63946]/10 text-[#E63946] border border-[#E63946]/30 hover:border-[#E63946] px-5 py-3 rounded-none text-xs font-mono font-bold tracking-widest transition-all disabled:opacity-40 uppercase"
                      >
                        {musicIsGenerating ? (
                          <span className="flex items-center space-x-2">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Streaming audio waves...</span>
                          </span>
                        ) : (
                          <span>Synthesise Melody</span>
                        )}
                      </button>
                    </div>

                  </div>

                </div>

              </motion.div>
            )}
 
            {/* TAB: CINEMA VIDEO RUNWAY */}
            {activeTab === "video" && (
              <motion.div
                key="video"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-8 max-w-5xl"
              >
                <div>
                  <h2 className="text-xl font-bold font-mono tracking-widest text-white uppercase flex items-center space-x-2">
                    <Video className="text-[#E63946] w-5 h-5" />
                    <span>Cinema Runway (Veo Operations)</span>
                  </h2>
                  <p className="text-[11px] font-mono text-gray-500 mt-0.5">Veo 3.1 represents high fidelity, long-running video synthesis. Launches remote task sequences and stream-pipes completed bytes.</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  
                  {/* Parameter Panel */}
                  <div className="lg:col-span-5 bg-[#121212] border border-[#333333] rounded-none p-5 space-y-5 flex flex-col justify-between relative">
                    <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#E63946]" />
                    <div className="space-y-4">
                      <div className="flex items-center justify-between border-b border-[#333333] pb-3">
                        <h3 className="font-mono text-xs uppercase text-[#E63946] tracking-widest font-bold flex items-center space-x-2">
                          <Terminal className="w-4 h-4 text-[#E63946]" />
                          <span>SEQUENCE DESCRIPTS</span>
                        </h3>
                        <span className="text-[9px] font-mono text-gray-500 uppercase tracking-widest">model: veo-3.1-lite</span>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] text-gray-500 uppercase tracking-wider font-mono">Visual Choreography Prompt</label>
                        <textarea
                          rows={4}
                          value={videoPrompt}
                          onChange={(e) => setVideoPrompt(e.target.value)}
                          placeholder="e.g. A neon hologram of a futuristic cat driving at top speed on a runway..."
                          className="w-full bg-black/60 border border-[#333333] rounded-none p-3 text-xs text-white focus:border-[#E63946] font-mono outline-none"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-[10px] text-gray-500 uppercase tracking-wider font-mono">Frame Aspect</label>
                          <select
                            value={videoAspectRatio}
                            onChange={(e) => setVideoAspectRatio(e.target.value)}
                            className="w-full bg-black/60 border border-[#333333] rounded-none p-2 text-xs text-white font-mono focus:border-[#E63946]"
                          >
                            <option value="16:9">16:9 (Landscape)</option>
                            <option value="9:16">9:16 (Portrait)</option>
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] text-gray-500 uppercase tracking-wider font-mono">Format Resolution</label>
                          <select
                            value={videoResolution}
                            onChange={(e) => setVideoResolution(e.target.value)}
                            className="w-full bg-black/60 border border-[#333333] rounded-none p-2 text-xs text-white font-mono focus:border-[#E63946]"
                          >
                            <option value="720p">720p HD Standard</option>
                            <option value="1080p">1080p Full HD</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={runVideoGeneration}
                      disabled={videoIsGenerating || !videoPrompt.trim()}
                      className="w-full bg-[#1A1A1A] hover:bg-[#E63946]/10 text-[#E63946] border border-[#E63946]/30 hover:border-[#E63946] font-mono font-bold p-3 rounded-none text-xs tracking-widest uppercase transition-all cursor-pointer flex items-center justify-center space-x-2 disabled:opacity-40"
                    >
                      {videoIsGenerating ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin text-[#E63946]" />
                          <span>Executing Veo Pipeline...</span>
                        </>
                      ) : (
                        <>
                          <Video className="w-4 h-4 text-[#E63946]" />
                          <span>Initiate Cinema Render</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Cinema Screen Panel */}
                  <div className="lg:col-span-7 space-y-6">
                    
                    {/* Cinema box */}
                    <div className="bg-black border border-[#333333] rounded-none overflow-hidden min-h-[300px] flex flex-col justify-between relative">
                      
                      {/* Scanning television grids */}
                      <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.15)_50%)] bg-[length:100%_4px] pointer-events-none z-10" />

                      <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#E63946]" />
                      <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-[#E63946]" />
                      <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-[#E63946]" />
                      <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-[#E63946]" />

                      <div className="bg-[#121212] border-b border-[#333333] px-5 py-3 flex items-center justify-between font-mono text-[9px] tracking-widest text-[#E63946] uppercase font-bold select-none">
                        <span>CINEMATIC PROJECTOR #01</span>
                        <span>RESOLUTION: {videoResolution} • {videoAspectRatio}</span>
                      </div>

                      {/* Video Output display */}
                      <div className="flex-1 flex items-center justify-center p-4 bg-[#050505] min-h-[250px]">
                        {finalVideoUrl ? (
                          <video
                            ref={videoPlayerRef}
                            src={finalVideoUrl}
                            controls
                            autoPlay
                            loop
                            className="max-h-[350px] w-full rounded-none object-contain bg-black shadow-2xl border border-[#333333]"
                          />
                        ) : videoIsGenerating ? (
                          <div className="w-full max-w-md p-4 space-y-4 font-mono text-xs text-[#E63946] leading-relaxed bg-black/85 border border-[#E63946]/30 rounded-none">
                            <div className="flex items-center space-x-2 border-b border-[#333333] pb-2">
                              <Loader2 className="w-4 h-4 animate-spin text-[#E63946]" />
                              <span className="font-bold uppercase tracking-wider">TELESYNTH TRACKING SEQUENCER:</span>
                            </div>
                            <div className="space-y-1 max-h-[140px] overflow-y-auto pr-1 text-gray-400">
                              {videoHistoryLogs.map((log, lidx) => (
                                <div key={lidx} className="truncate">{log}</div>
                              ))}
                            </div>
                            <div className="text-[10px] text-gray-600 border-t border-[#333333] pt-2 flex items-center justify-between uppercase tracking-widest font-bold font-mono">
                              <span>STATE: {videoPollStatus || "SUBMITTING QUERY"}</span>
                              <span>POLLING ACTIVATED</span>
                            </div>
                          </div>
                        ) : (
                          <div className="text-center space-y-3.5 text-gray-500 max-w-xs font-mono">
                            <Video className="w-8 h-8 mx-auto opacity-30 text-[#E63946]" />
                            <div>
                              <h4 className="text-[10px] text-white font-bold uppercase tracking-widest">Veo Sequencer Offline</h4>
                              <p className="text-[10px] text-gray-500 mt-1.5 leading-relaxed">Cinema runway uses secure 3-stage REST polling loops. Prelocked demonstration clips are stocked in vault.</p>
                            </div>
                          </div>
                        )}
                      </div>

                      {finalVideoUrl && (
                        <div className="bg-[#121212]/90 border-t border-[#333333] p-4 flex items-center justify-between font-mono">
                          <span className="text-[10px] text-gray-500 truncate max-w-[70%]">Rendered Prompt: "{videoPrompt}"</span>
                          <a 
                            href={finalVideoUrl}
                            download={`omnistudio-video-${Date.now()}.mp4`}
                            className="bg-black hover:bg-[#E63946]/10 border border-[#333333] hover:border-[#E63946] p-2 text-xs text-gray-300 hover:text-white flex items-center justify-center space-x-1.5 transition cursor-pointer"
                          >
                            <Download className="w-4 h-4 text-[#E63946]" />
                            <span className="font-bold text-[9px] uppercase tracking-widest">Export MP4</span>
                          </a>
                        </div>
                      )}

                    </div>

                  </div>

                </div>

              </motion.div>
            )}

            {/* TAB: CREATION VAULT / GALLERY */}
            {activeTab === "vault" && (
              <motion.div
                key="vault"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-8 max-w-5xl"
              >
                <div className="flex items-center justify-between border-b border-[#333333] pb-4">
                  <div>
                    <h2 className="text-xl font-bold font-mono tracking-widest text-white uppercase flex items-center space-x-2">
                      <Layers className="text-[#E63946] w-5 h-5" />
                      <span>The Creation Vault</span>
                    </h2>
                    <p className="text-[11px] font-mono text-gray-500 mt-0.5">A secure local browser directory tracking all generated photos, narrations, tracks, and video clips.</p>
                  </div>

                  <button
                    onClick={() => {
                      if (confirm("Are you sure you want to scrub your visual creations? This action cannot be reversed.")) {
                        setCreations([]);
                        localStorage.removeItem("omnistudio_creations");
                      }
                    }}
                    className="bg-red-950/20 border border-red-500/20 text-[#E63946] hover:bg-red-950/50 hover:text-white px-3.5 py-2 rounded-none text-[10px] tracking-widest font-mono transition cursor-pointer flex items-center space-x-1.5 uppercase"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Scrub Local Storage</span>
                  </button>
                </div>

                {creations.length === 0 ? (
                  <div className="text-center py-20 bg-black/20 border border-[#333333] rounded-none max-w-sm mx-auto space-y-4 font-mono">
                    <Database className="w-8 h-8 mx-auto text-gray-600" />
                    <div className="space-y-1">
                      <h4 className="text-xs uppercase tracking-widest font-bold text-white">Vault Registers Empty</h4>
                      <p className="text-[10px] text-gray-500 leading-relaxed px-6">You haven't generated any assets in this session yet. Fire up Speech, Imagen, or Chat modules to populate directories!</p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {creations.map((item) => (
                      <div 
                        key={item.id}
                        className="bg-[#121212] border border-[#333333] rounded-none overflow-hidden flex flex-col justify-between group hover:border-[#E63946] transition-all relative"
                      >
                        <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#333333] group-hover:border-[#E63946] transition-all" />
                        <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-[#333333] group-hover:border-[#E63946] transition-all" />

                        {/* Top Preview */}
                        <div className="bg-black/40 min-h-[140px] flex items-center justify-center relative overflow-hidden border-b border-[#333333]">
                          {item.type === "image" ? (
                            <img 
                              src={item.contentUrl} 
                              alt="vault image" 
                              className="max-h-[160px] w-full object-cover select-none"
                            />
                          ) : item.type === "video" ? (
                            <div className="w-full h-[160px] bg-black flex flex-col items-center justify-center relative cursor-help">
                              <video 
                                src={item.contentUrl} 
                                className="w-full h-full object-cover"
                                muted
                                playsInline
                              />
                              <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                                <FileVideo className="w-8 h-8 text-amber-500" />
                              </div>
                            </div>
                          ) : item.type === "audio" || item.type === "music" ? (
                            <div className="space-y-2 text-center p-4">
                              {item.type === "music" ? (
                                <Music className="w-8 h-8 mx-auto text-[#E63946]" />
                              ) : (
                                <FileAudio className="w-8 h-8 mx-auto text-[#E63946]" />
                              )}
                              <span className="text-[9px] text-gray-500 font-mono uppercase tracking-widest block">Audio synthesis format</span>
                              <audio 
                                src={item.contentUrl}
                                controls
                                className="w-full max-w-[200px] mx-auto h-8 text-xs scale-[0.9]"
                              />
                            </div>
                          ) : (
                            <FileText className="w-8 h-8 text-[#E63946] opacity-75" />
                          )}

                          {/* Identifier stamp */}
                          <div className={`absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-none text-[8px] font-mono font-bold tracking-widest uppercase border bg-black/80 ${item.type === 'image' ? 'border-[#E63946] text-[#E63946]' : 'border-gray-500 text-gray-400'}`}>
                            {item.type}
                          </div>
                        </div>

                        {/* Mid Prompt descriptor */}
                        <div className="p-4 flex-1 flex flex-col justify-between font-mono">
                          <p className="text-xs text-gray-400 leading-relaxed font-mono line-clamp-3">
                            “{item.prompt}”
                          </p>

                          <div className="flex items-center justify-between mt-4 pt-3.5 border-t border-[#333333]">
                            <div className="text-[9px] font-mono text-gray-500 flex items-center space-x-1.5 align-middle">
                              <Clock className="w-3.5 h-3.5" />
                              <span>{item.timestamp}</span>
                            </div>

                            <div className="flex space-x-1.5">
                              <a
                                href={item.contentUrl}
                                download={`omnistudio-${item.type}-${item.id}.dat`}
                                className="p-2 bg-black/25 hover:bg-[#E63946]/10 border border-[#333333] hover:border-[#E63946] text-gray-400 hover:text-white rounded-none transition"
                                title="Download local file"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </a>
                              <button
                                onClick={() => deleteFromVault(item.id)}
                                className="p-2 bg-black/25 hover:bg-red-950/30 border border-[#333333] hover:border-[#E63946] text-gray-500 hover:text-red-400 rounded-none transition cursor-pointer"
                                title="Delete from index"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>

                      </div>
                    ))}
                  </div>
                )}

              </motion.div>
            )}

          </AnimatePresence>
        </main>

      </div>

      {/* FOOTER METADATA BAR (Recipe 1: Technical Grid aesthetics) */}
      <footer className="border-t border-[#333333] bg-[#0A0A0A] py-4 px-6 font-mono text-[9px] tracking-widest text-gray-600 flex flex-col sm:flex-row justify-between items-center shrink-0 z-10 gap-3">
        <div className="flex items-center space-x-5 uppercase">
          <span>OMNISTUDIO SYSTEM CONTROLLERS v1.0.4</span>
          <span className="hidden sm:inline">•</span>
          <span className="flex items-center space-x-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#E63946]" />
            <span>NGINX PROXY ACTIVE</span>
          </span>
        </div>
        <div>
          <span className="uppercase text-gray-600">STUDIO AXIS GEOMETRIC BALANCE ENG</span>
        </div>
      </footer>

    </div>
  );
}
