# VLM Run Node SDK Sample

A minimal sample showing how to use the [`vlmrun`](https://www.npmjs.com/package/vlmrun) Node SDK to run a video skill against a local video file.

## Prerequisites

- Node.js 18+
- A VLM Run API key

## Setup

1. Install dependencies:

   ```bash
   npm i
   ```

2. Create a `.env` file in the project root with the following variables:

   ```bash
   API_KEY=your_vlmrun_api_key
   BASE_URL=https://api.vlm.run/v1
   ```

   - `API_KEY` — your VLM Run API key (required).
   - `BASE_URL` — the VLM Run API base URL. Defaults to `https://api.vlm.run/v1` if omitted.

3. Place the video you want to analyze at the project root as `demo_video.mp4` (the path used by `video-skills-demo.ts`).

## Run

Execute the demo script with `tsx`:

```bash
npx tsx video-skills-demo.ts
```

The script will:

1. Fetch the `Video-UI-transcription` skill.
2. Upload `demo_video.mp4`.
3. Submit a batch video prediction with the skill attached.
4. Wait for the prediction to complete and print the response.
