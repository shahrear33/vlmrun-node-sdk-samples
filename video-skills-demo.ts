import { VlmRun, SkillInfo, PredictionResponse, FileResponse } from "vlmrun";
import { config } from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
config({ path: path.join(__dirname, ".env") });

const client = new VlmRun({
  apiKey: process.env.API_KEY ?? "",
  baseURL: process.env.BASE_URL ?? "https://api.vlm.run/v1",
});

const LOCAL_VIDEO_PATH = path.join(__dirname, "demo_video.mp4");

const SKILL_NAME = "video-scene-analyzer";
const SKILL_DESCRIPTION =
  "Analyzes video content to identify scenes, activities, objects, and on-screen text. " +
  "Returns a structured summary covering visual events, spoken audio, and timestamps.";

const SKILL_PROMPT =
  "You are a video analysis expert. Given a video, extract structured information " +
  "about each scene: what is happening visually, any spoken or on-screen text, " +
  "key objects or people visible, the dominant activity, and the approximate " +
  "start and end time of that scene. Be concise but precise.";

const SKILL_JSON_SCHEMA = {
  type: "object",
  properties: {
    title: {
      type: "string",
      description: "A short descriptive title for the entire video",
    },
    duration_seconds: {
      type: "number",
      description: "Total duration of the video in seconds",
    },
    scenes: {
      type: "array",
      description: "List of scenes identified in the video",
      items: {
        type: "object",
        properties: {
          start_time: {
            type: "number",
            description: "Scene start time in seconds",
          },
          end_time: {
            type: "number",
            description: "Scene end time in seconds",
          },
          activity: {
            type: "string",
            description: "Primary activity or action in the scene",
          },
          objects: {
            type: "array",
            items: { type: "string" },
            description: "Key objects or people visible",
          },
          audio_transcript: {
            type: "string",
            description: "Any spoken words or audio content in this scene",
          },
          on_screen_text: {
            type: "string",
            description: "Any text visible on screen",
          },
        },
        required: ["start_time", "end_time", "activity"],
      },
    },
  },
  required: ["title", "scenes"],
};

function section(title: string): void {
  console.log(`\n${"═".repeat(64)}`);
  console.log(`  ${title}`);
  console.log("═".repeat(64));
}

function log(label: string, value: unknown): void {
  console.log(`\n[${label}]`);
  console.log(JSON.stringify(value, null, 2));
}

// ─── Step 1: Create a video analysis skill ───────────────────────────────────

section("Step 1 — Create a video analysis skill");
console.log("Creating skill:", SKILL_NAME);

const createdSkill: SkillInfo = await client.skills.create({
  name: SKILL_NAME,
  description: SKILL_DESCRIPTION,
  prompt: SKILL_PROMPT,
  jsonSchema: SKILL_JSON_SCHEMA,
});

log("Created skill", {
  id: createdSkill.id,
  name: createdSkill.name,
  skill_version: createdSkill.skill_version,
  status: createdSkill.status,
  is_public: createdSkill.is_public,
});

// ─── Step 2a: List skills ─────────────────────────────────────────────────────

section("Step 2a — List skills (grouped, latest version per name)");

const allSkills: SkillInfo[] = await client.skills.list({
  limit: 10,
  grouped: true,
  descending: true,
});

console.log(`Found ${allSkills.length} skill(s) (showing up to 10):`);
allSkills.forEach((s: SkillInfo, i: number) => {
  console.log(
    `  ${i + 1}. ${s.name}  version=${s.skill_version ?? "n/a"}  status=${s.status}`,
  );
});

// ─── Step 2b: Get a specific skill by name ────────────────────────────────────

section("Step 2b — Get the newly created skill by name");

const fetchedSkill: SkillInfo = await client.skills.get({
  name: createdSkill.name,
});

log("Fetched skill", {
  id: fetchedSkill.id,
  name: fetchedSkill.name,
  skill_version: fetchedSkill.skill_version,
  description: fetchedSkill.description,
  status: fetchedSkill.status,
});

// ─── Step 3a: Upload video file ───────────────────────────────────────────────

section("Step 3a — Upload video file");
console.log(`Uploading: ${LOCAL_VIDEO_PATH}`);

const uploadedFile: FileResponse = await client.files.upload({
  filePath: LOCAL_VIDEO_PATH,
  purpose: "vision",
  checkDuplicate: false,
});

log("Uploaded file", {
  id: uploadedFile.id,
  filename: uploadedFile.filename,
  purpose: uploadedFile.purpose,
});

// ─── Step 3b: Run video.generate() with the skill attached ───────────────────

section("Step 3b — Run video.generate() with the skill attached");
console.log(`File ID : ${uploadedFile.id}`);
console.log(
  `Skill   : ${fetchedSkill.name}  (version: ${fetchedSkill.skill_version ?? "latest"})`,
);
console.log("Submitting batch prediction …");

const prediction: PredictionResponse = await client.video.generate({
  fileId: uploadedFile.id,
  model: "vlm-1",
  domain: "video.transcription",
  batch: true,
  config: {
    skills: [
      {
        skillName: fetchedSkill.name,
        skillVersion: fetchedSkill.skill_version ?? "latest",
      },
    ],
  },
  metadata: {
    environment: "dev",
    allowTraining: false,
  },
});

log("Prediction submitted", {
  id: prediction.id,
  status: prediction.status,
  created_at: prediction.created_at,
});

// ─── Step 3c: Wait for prediction to complete ────────────────────────────────

section("Step 3c — Wait for prediction to complete");
console.log(`Waiting for prediction ${prediction.id} …`);

const completed: PredictionResponse = await client.predictions.wait(
  prediction.id,
  300,
);

log("Completed prediction", {
  id: completed.id,
  status: completed.status,
  completed_at: completed.completed_at,
  usage: completed.usage,
});

if (completed.response) {
  log("Prediction response (video analysis)", completed.response);
} else {
  console.log("\n[response] (null — prediction may have failed or timed out)");
}
