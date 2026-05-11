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

const SKILL_NAME = "Video-UI-transcription";

function section(title: string): void {
  console.log(`\n${"═".repeat(64)}`);
  console.log(`  ${title}`);
  console.log("═".repeat(64));
}

function log(label: string, value: unknown): void {
  console.log(`\n[${label}]`);
  console.log(JSON.stringify(value, null, 2));
}

// ─── Step 2b: Get a specific skill by name ────────────────────────────────────

section("Step 2b — Get the newly created skill by name");

const fetchedSkill: SkillInfo = await client.skills.get({
  name: SKILL_NAME,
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
