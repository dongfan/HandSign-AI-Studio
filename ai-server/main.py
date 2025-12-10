# main.py

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from .inference_asl import predict_asl
import os

app = FastAPI()

# ====== CORS 허용 (Next.js 프론트 연결 필수) ======
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],   # 필요하면 특정 도메인만 허용 가능
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ====== Request Model ======
class LandmarkRequest(BaseModel):
    landmarks: list  # 21x3 배열

# ====== Routes ======

@app.get("/")
def home():
    return {"status": "ASL server running"}

@app.post("/predict-asl")
def predict_asl_endpoint(req: LandmarkRequest):

    # landmarks: list of dict => list of [x,y,z]
    fixed_landmarks = []
    for lm in req.landmarks:
        if isinstance(lm, dict):
            fixed_landmarks.append([lm["x"], lm["y"], lm["z"]])
        else:
            fixed_landmarks.append(lm)

    label, conf = predict_asl(fixed_landmarks)

    return {
        "label": label,
        "confidence": conf
    }

@app.post("/save-landmark-batch")
def save_landmark_batch(data: list):
    os.makedirs("dataset", exist_ok=True)
    path = "dataset/custom_landmarks.json"

    if os.path.exists(path):
        saved = json.load(open(path, "r"))
    else:
        saved = []

    saved.extend(data)

    json.dump(saved, open(path, "w"), indent=2)

    return {"status": "ok", "count": len(saved)}