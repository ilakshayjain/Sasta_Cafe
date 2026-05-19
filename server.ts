import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, GenerateVideosOperation } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Set high limits so users can upload imagery for AI Editing
app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ extended: true, limit: "15mb" }));

// Lazy initializer for Google Gen AI client
let aiClient: GoogleGenAI | null = null;
function getGemini(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey === "") {
    throw new Error("GEMINI_API_KEY environment variable is not configured. Please supply your API key in Settings > Secrets inside Google AI Studio.");
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// REST APIs
// 1. Health check & configuration probe
app.get("/api/probe", (req, res) => {
  const key = process.env.GEMINI_API_KEY;
  const isConfigured = !!key && key !== "MY_GEMINI_API_KEY" && key !== "";
  res.json({
    status: "ok",
    apiKeyConfigured: isConfigured,
    msg: isConfigured ? "Gemini Service Operational" : "Please inject a valid GEMINI_API_KEY under Settings > Secrets."
  });
});

// 2. High density text generation & groundings
app.post("/api/generate", async (req, res) => {
  try {
    const { prompt, systemInstruction, model, useSearch } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: "Empty prompt not allowed." });
    }

    const ai = getGemini();
    const config: any = {};
    if (systemInstruction) {
      config.systemInstruction = systemInstruction;
    }
    if (useSearch) {
      config.tools = [{ googleSearch: {} }];
    }

    const targetModel = model || "gemini-3-flash-preview";

    const response = await ai.models.generateContent({
      model: targetModel,
      contents: prompt,
      config,
    });

    const text = response.text;
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || null;

    res.json({ text, groundingChunks });
  } catch (err: any) {
    console.error("Text generate error:", err);
    res.status(512).json({ error: err.message || "Failed to generate text." });
  }
});

// 3. Image Playground - Creation
app.post("/api/generate-image", async (req, res) => {
  try {
    const { prompt, aspectRatio, hdMode } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: "Empty prompt not allowed." });
    }

    const ai = getGemini();
    const model = hdMode ? "gemini-3.1-flash-image-preview" : "gemini-2.5-flash-image";

    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [{ text: prompt }]
      },
      config: {
        imageConfig: {
          aspectRatio: aspectRatio || "1:1",
          imageSize: "1K"
        }
      }
    });

    let imageUrl = "";
    let descriptionText = "";

    const parts = response.candidates?.[0]?.content?.parts;
    if (parts) {
      for (const part of parts) {
        if (part.inlineData) {
          imageUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        } else if (part.text) {
          descriptionText += part.text;
        }
      }
    }

    if (!imageUrl) {
      throw new Error("No image data returned from generator. Make sure your prompt doesn't trigger filters.");
    }

    res.json({ imageUrl, text: descriptionText });
  } catch (err: any) {
    console.error("Image generate error:", err);
    res.status(500).json({ error: err.message || "Failed to generate image." });
  }
});

// 4. Image Playground - Editing / Refinement
app.post("/api/edit-image", async (req, res) => {
  try {
    const { imageBase64, mimeType, description } = req.body;
    if (!imageBase64 || !description) {
      return res.status(400).json({ error: "Missing source image bytes or description prompt." });
    }

    // Strip base64 headers if present
    let cleanBase64 = imageBase64;
    let cleanMime = mimeType || "image/png";
    if (imageBase64.includes(";base64,")) {
      const parts = imageBase64.split(";base64,");
      cleanMime = parts[0].replace("data:", "");
      cleanBase64 = parts[1];
    }

    const ai = getGemini();
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: {
        parts: [
          {
            inlineData: {
              data: cleanBase64,
              mimeType: cleanMime
            }
          },
          { text: description }
        ]
      }
    });

    let imageUrl = "";
    let text = "";
    const parts = response.candidates?.[0]?.content?.parts;
    if (parts) {
      for (const part of parts) {
        if (part.inlineData) {
          imageUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        } else if (part.text) {
          text += part.text;
        }
      }
    }

    if (!imageUrl) {
      throw new Error("Editing model did not return modified base64. Ensure description is achievable.");
    }

    res.json({ imageUrl, text });
  } catch (err: any) {
    console.error("Image edit error:", err);
    res.status(500).json({ error: err.message || "Failed to edit image." });
  }
});

// 5. Sound & Narration Lab - Speak
app.post("/api/tts", async (req, res) => {
  try {
    const { text, voice, isMultiSpeaker, userVoice, modelVoice } = req.body;
    if (!text) {
      return res.status(400).json({ error: "Prompt conversation text is required." });
    }

    const ai = getGemini();
    let response;

    if (isMultiSpeaker) {
      const prompt = `TTS the following conversation between Joe and Jane:
        Joe: ${text}
        Jane: Wow! That explanation makes perfect sense. Tell me more!`;

      response = await ai.models.generateContent({
        model: "gemini-3.1-flash-tts-preview",
        contents: [{ parts: [{ text: prompt }] }],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            multiSpeakerVoiceConfig: {
              speakerVoiceConfigs: [
                {
                  speaker: "Joe",
                  voiceConfig: { prebuiltVoiceConfig: { voiceName: userVoice || "Zephyr" } }
                },
                {
                  speaker: "Jane",
                  voiceConfig: { prebuiltVoiceConfig: { voiceName: modelVoice || "Kore" } }
                }
              ]
            }
          }
        }
      });
    } else {
      response = await ai.models.generateContent({
        model: "gemini-3.1-flash-tts-preview",
        contents: [{ parts: [{ text: `Say clearly: ${text}` }] }],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: voice || "Kore" }
            }
          }
        }
      });
    }

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new Error("Google GenAI returned no audio speech format.");
    }

    res.json({ audioBase64: base64Audio });
  } catch (err: any) {
    console.error("TTS generation error:", err);
    res.status(500).json({ error: err.message || "Failed to generate speech." });
  }
});

// 6. Sound & Narration Lab - Music
app.post("/api/music", async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: "Musical instruction prompt is required." });
    }

    const ai = getGemini();
    const responseStream = await ai.models.generateContentStream({
      model: "lyria-3-clip-preview",
      contents: prompt,
    });

    let audioBase64 = "";
    let lyrics = "";
    let mimeType = "audio/wav";

    for await (const chunk of responseStream) {
      const parts = chunk.candidates?.[0]?.content?.parts;
      if (!parts) continue;
      for (const part of parts) {
        if (part.inlineData?.data) {
          if (!audioBase64 && part.inlineData.mimeType) {
            mimeType = part.inlineData.mimeType;
          }
          audioBase64 += part.inlineData.data;
        }
        if (part.text && !lyrics) {
          lyrics = part.text;
        }
      }
    }

    if (!audioBase64) {
      throw new Error("No musical audio bytes were streamed back.");
    }

    res.json({ audioBase64, mimeType, lyrics });
  } catch (err: any) {
    console.error("Lyria music generator error:", err);
    res.status(500).json({ error: err.message || "Failed to synthesize music." });
  }
});

// 7. Video Runway - Start
app.post("/api/generate-video", async (req, res) => {
  try {
    const { prompt, resolution, aspectRatio } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: "Description prompt for video runway is required." });
    }

    const ai = getGemini();
    const operation = await ai.models.generateVideos({
      model: "veo-3.1-lite-generate-preview",
      prompt,
      config: {
        numberOfVideos: 1,
        resolution: resolution || "720p",
        aspectRatio: aspectRatio || "16:9"
      }
    });

    res.json({ operationName: operation.name });
  } catch (err: any) {
    console.error("Video initiate error:", err);
    res.status(500).json({ error: err.message || "Failed to trigger video generation." });
  }
});

// 8. Video Runway - Poll
app.post("/api/video-status", async (req, res) => {
  try {
    const { operationName } = req.body;
    if (!operationName) {
      return res.status(400).json({ error: "Operation locator name is required." });
    }

    const ai = getGemini();
    const op = new GenerateVideosOperation();
    op.name = operationName;

    const updated = await ai.operations.getVideosOperation({ operation: op });
    res.json({ done: updated.done, response: updated.response });
  } catch (err: any) {
    console.error("Video active poll error:", err);
    res.status(500).json({ error: err.message || "Failed to retrieve operation status." });
  }
});

// 9. Video Runway - Pipe Source Bytes to client safe & private
app.post("/api/video-download", async (req, res) => {
  try {
    const { operationName } = req.body;
    if (!operationName) {
      return res.status(400).json({ error: "Operation name locator is required." });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey === "") {
      return res.status(500).json({ error: "Key not configured. Inject variables." });
    }

    const ai = getGemini();
    const op = new GenerateVideosOperation();
    op.name = operationName;

    const updated = await ai.operations.getVideosOperation({ operation: op });
    const uri = updated.response?.generatedVideos?.[0]?.video?.uri;
    if (!uri) {
      return res.status(404).json({ error: "Video URL not resolved yet. Make sure generation is complete." });
    }

    const videoRes = await fetch(uri, {
      headers: { "x-goog-api-key": apiKey }
    });

    if (!videoRes.ok) {
      throw new Error(`Cloud storage read failed: ${videoRes.statusText}`);
    }

    res.setHeader("Content-Type", "video/mp4");
    res.setHeader("Content-Disposition", `attachment; filename="studio-video-${Date.now()}.mp4"`);

    if (videoRes.body) {
      const responseStream = videoRes.body;
      const reader = responseStream.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        res.write(Buffer.from(value));
      }
      res.end();
    } else {
      res.status(500).json({ error: "Input stream empty on Google servers." });
    }
  } catch (err: any) {
    console.error("Video download streaming error:", err);
    if (!res.headersSent) {
      res.status(500).json({ error: err.message || "Failed to stream video bytes." });
    }
  }
});

async function boot() {
  // Vite dev mode mounting
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Dist serving in production
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[OmniStudio AI Server] serving port ${PORT}`);
  });
}

if (process.env.VERCEL !== "1") {
  boot().catch((err) => {
    console.error("OmniStudio Server boot failed:", err);
  });
}

export default app;
