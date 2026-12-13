# 🎞️ Video Frame Scrubber (ComfyUI)

**Pick a frame from a video like in YouTube, then click "Extract Frame" to save it.**
No more guessing frame numbers.

![Video Frame Scrubber node](docs/screenshot.png)

## What it does
- Connect **images** (e.g. VAE Decode) or a **video** (Load Video), then press Run
- Drag the red bar (hover shows a preview) → **Extract Frame** saves a full-res PNG to `output/extracted_frames/`
- Saved frames appear as thumbnails and yellow markers. Click one to jump back to it.
- Outputs `selected_frame`, so the chosen frame can feed the rest of the workflow

**Keys** (click the player first): `Space` play · `← →` 1 frame · `Shift` 10 frames · `E` extract

## Install
```
cd ComfyUI/custom_nodes
git clone https://github.com/lukedude06/ComfyUI-VideoFrameScrubber
```
Restart ComfyUI. The node is under `image/video`. No extra dependencies.
