import asyncio
import json
import os
import threading
import uuid
from collections import OrderedDict
from concurrent.futures import ThreadPoolExecutor

import torch
from PIL import Image
from PIL.PngImagePlugin import PngInfo
from aiohttp import web

import folder_paths
from server import PromptServer

PREVIEW_SUBFOLDER = "frame_scrubber"
PREVIEW_MAX_SIDE = 1280      # previews shown in the player are downscaled to this
PREVIEW_QUALITY = 88         # JPEG quality of the previews
MAX_CACHED_SESSIONS = 3      # full-resolution frame sets kept in RAM for extraction

_RESAMPLE = getattr(Image, "Resampling", Image).BILINEAR

# session id -> {"frames": uint8 ndarray [N,H,W,C], "fps": float}
_sessions = OrderedDict()
# node unique id -> (session id, [preview paths])
_node_sessions = {}
_lock = threading.Lock()


# --------------------------------------------------------------------------- helpers
def _to_uint8(images):
    """IMAGE tensor [N,H,W,C] float 0..1 -> uint8 numpy, converted in chunks to save RAM."""
    if images.dim() == 3:
        images = images.unsqueeze(0)
    chunks = []
    for start in range(0, images.shape[0], 16):
        part = images[start:start + 16].detach().float().clamp(0, 1).mul(255.0).round()
        chunks.append(part.to(torch.uint8).cpu())
    return torch.cat(chunks, 0).numpy()


def _to_pil(frame):
    channels = frame.shape[-1]
    if channels == 1:
        return Image.fromarray(frame[..., 0], "L")
    if channels == 4:
        return Image.fromarray(frame, "RGBA")
    return Image.fromarray(frame[..., :3], "RGB")


def _save_preview(frame, path):
    img = _to_pil(frame).convert("RGB")
    w, h = img.size
    scale = PREVIEW_MAX_SIDE / max(w, h)
    if scale < 1:
        img = img.resize((max(1, round(w * scale)), max(1, round(h * scale))), _RESAMPLE)
    img.save(path, "JPEG", quality=PREVIEW_QUALITY)


def _frames_from_video(video):
    """Support ComfyUI's native VIDEO type (Load Video / Create Video nodes)."""
    try:
        comps = video.get_components()
        fps = float(comps.frame_rate) if getattr(comps, "frame_rate", None) else None
        return comps.images, fps
    except Exception as e:  # pragma: no cover - depends on ComfyUI version
        raise ValueError(f"Video Frame Scrubber: could not read frames from the VIDEO input ({e})")


def _remove_files(paths):
    for p in paths:
        try:
            os.remove(p)
        except OSError:
            pass


def _save_full_frame(frame, prefix, index, fps):
    output_dir = folder_paths.get_output_directory()
    img = _to_pil(frame)
    w, h = img.size
    full_folder, filename, counter, subfolder, _ = folder_paths.get_save_image_path(prefix, output_dir, w, h)
    os.makedirs(full_folder, exist_ok=True)

    meta = PngInfo()
    meta.add_text("frame_scrubber", json.dumps({
        "frame": index,
        "fps": fps,
        "time_seconds": round(index / fps, 4) if fps else None,
    }))

    fname = f"{filename}_{counter:05}_.png"
    img.save(os.path.join(full_folder, fname), pnginfo=meta, compress_level=4)
    rel = "/".join(p for p in ("output", subfolder, fname) if p)
    return {"filename": fname, "subfolder": subfolder, "type": "output", "frame": index, "relative_path": rel}


# --------------------------------------------------------------------------- node
class VideoFrameScrubber:
    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "filename_prefix": ("STRING", {
                    "default": "extracted_frames/frame",
                    "tooltip": "Where extracted frames are saved inside the ComfyUI output folder.",
                }),
                "fps": ("FLOAT", {
                    "default": 24.0, "min": 1.0, "max": 240.0, "step": 0.5,
                    "tooltip": "Playback speed and timecode. Ignored when a VIDEO input provides its own frame rate.",
                }),
                "frame_index": ("INT", {
                    "default": 0, "min": 0, "max": 1000000, "step": 1,
                    "tooltip": "Follows the scrubber automatically. The frame sent to the 'selected_frame' output.",
                }),
            },
            "optional": {
                "images": ("IMAGE", {"tooltip": "Video frames as an image batch (e.g. from VAE Decode)."}),
                "video": ("VIDEO", {"tooltip": "A ComfyUI VIDEO (e.g. from Load Video). Used when 'images' is not connected."}),
            },
            "hidden": {"unique_id": "UNIQUE_ID"},
        }

    RETURN_TYPES = ("IMAGE", "IMAGE", "INT")
    RETURN_NAMES = ("selected_frame", "all_frames", "frame_index")
    OUTPUT_TOOLTIPS = (
        "The frame currently chosen on the scrubber.",
        "All frames, passed through unchanged.",
        "Index of the chosen frame.",
    )
    FUNCTION = "run"
    CATEGORY = "image/video"
    OUTPUT_NODE = True
    DESCRIPTION = ("Scrub through a generated video like in a video player and click "
                   "'Extract Frame' to save the frame you are looking at.")

    def run(self, filename_prefix, fps, frame_index, images=None, video=None, unique_id=None):
        from_video = False
        if images is None and video is not None:
            images, video_fps = _frames_from_video(video)
            if video_fps:
                fps = video_fps
                from_video = True
        if images is None:
            raise ValueError("Video Frame Scrubber: connect either 'images' or 'video'.")
        if images.dim() == 3:
            images = images.unsqueeze(0)

        frames = _to_uint8(images)
        count, height, width = frames.shape[0], frames.shape[1], frames.shape[2]
        index = max(0, min(int(frame_index), count - 1))

        session = uuid.uuid4().hex[:12]
        temp_dir = os.path.join(folder_paths.get_temp_directory(), PREVIEW_SUBFOLDER)
        os.makedirs(temp_dir, exist_ok=True)
        prefix = f"vfs_{session}_"
        paths = [os.path.join(temp_dir, f"{prefix}{i:05}.jpg") for i in range(count)]

        with ThreadPoolExecutor(max_workers=min(8, os.cpu_count() or 4)) as pool:
            list(pool.map(_save_preview, frames, paths))

        old_paths = []
        with _lock:
            old = _node_sessions.get(str(unique_id))
            if old:
                _sessions.pop(old[0], None)
                old_paths = old[1]
            _node_sessions[str(unique_id)] = (session, paths)
            _sessions[session] = {"frames": frames, "fps": float(fps)}
            while len(_sessions) > MAX_CACHED_SESSIONS:
                _sessions.popitem(last=False)
        _remove_files(old_paths)

        info = {
            "session": session,
            "count": count,
            "fps": float(fps),
            "width": width,
            "height": height,
            "subfolder": PREVIEW_SUBFOLDER,
            "prefix": prefix,
            "fromVideo": from_video,
        }
        selected = images[index:index + 1]
        return {"ui": {"frame_scrubber": [info]}, "result": (selected, images, index)}


# --------------------------------------------------------------------------- API route
@PromptServer.instance.routes.post("/frame_scrubber/extract")
async def frame_scrubber_extract(request):
    try:
        data = await request.json()
        session = str(data.get("session", ""))
        index = int(data.get("frame", 0))
        prefix = str(data.get("filename_prefix") or "extracted_frames/frame").strip() or "extracted_frames/frame"
    except Exception:
        return web.json_response({"error": "Invalid request."}, status=400)

    with _lock:
        entry = _sessions.get(session)
        if entry is not None:
            _sessions.move_to_end(session)

    if entry is None:
        return web.json_response(
            {"error": "These frames are no longer in memory. Run the workflow again to reload them."},
            status=410,
        )

    frames = entry["frames"]
    if not 0 <= index < len(frames):
        return web.json_response({"error": f"Frame {index} is out of range."}, status=400)

    try:
        loop = asyncio.get_running_loop()
        result = await loop.run_in_executor(None, _save_full_frame, frames[index], prefix, index, entry["fps"])
    except Exception as e:
        return web.json_response({"error": f"Could not save frame: {e}"}, status=400)
    return web.json_response(result)


NODE_CLASS_MAPPINGS = {"VideoFrameScrubber": VideoFrameScrubber}
NODE_DISPLAY_NAME_MAPPINGS = {"VideoFrameScrubber": "Video Frame Scrubber (Extract Frame)"}
