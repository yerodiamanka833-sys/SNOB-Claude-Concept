"""Upscale the trailer's fit photos 4x with OpenCV's EDSR super-resolution, then a light unsharp mask.

The photos in public/fits are small (~300-600 px wide); full-bleed in a 1080x1920 frame they would go
soft. EDSR (Lim et al. 2017) restores edges and texture well enough that the frame reads as a photograph.

    pip install "opencv-contrib-python-headless<5" numpy
    curl -L -o marketing/trailer/build/EDSR_x4.pb \
      https://raw.githubusercontent.com/Saafke/EDSR_Tensorflow/master/models/EDSR_x4.pb   # Apache-2.0
    python3 marketing/trailer/upscale.py            # all trailer photos -> marketing/trailer/build/sr/

Outputs are build artefacts (gitignored). index.html falls back to the originals when they are missing.
"""
import sys
import time
from pathlib import Path

import cv2

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
MODEL = HERE / "build" / "EDSR_x4.pb"
OUT = HERE / "build" / "sr"
IDS = ["f46", "f39", "f01", "f33", "f12", "f26", "f13", "f16", "f43", "f35", "f22", "f28"]


def main(ids):
    if not MODEL.exists():
        sys.exit(f"missing {MODEL}: download it first (see the docstring)")
    OUT.mkdir(parents=True, exist_ok=True)
    sr = cv2.dnn_superres.DnnSuperResImpl_create()
    sr.readModel(str(MODEL))
    sr.setModel("edsr", 4)
    for i in ids:
        dst = OUT / f"{i}.jpg"
        if dst.exists():
            continue
        t0 = time.time()
        img = cv2.imread(str(ROOT / "public" / "fits" / f"{i}.webp"), cv2.IMREAD_COLOR)
        up = sr.upsample(img)
        blur = cv2.GaussianBlur(up, (0, 0), 1.6)
        up = cv2.addWeighted(up, 1.35, blur, -0.35, 0)
        cv2.imwrite(str(dst), up, [cv2.IMWRITE_JPEG_QUALITY, 93])
        print(i, img.shape[1::-1], "->", up.shape[1::-1], f"{time.time() - t0:.0f}s", flush=True)


if __name__ == "__main__":
    main(sys.argv[1:] or IDS)
