from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import numpy as np
import cv2

from yolo_model import YoloHandDetector

app = FastAPI(title="YOLO Gesture Server")

# CORS 설정 (개발 단계에서는 * 허용, 나중에 도메인 제한 가능)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # 예: ["http://localhost:3000"]
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# YOLO 모델 로드 (서버 시작 시 1번만 로드)
detector = YoloHandDetector(model_path="yolov8n.pt")


class DetectionResponse(BaseModel):
    class_name: str
    confidence: float
    bbox: list


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.post("/detect")
async def detect(file: UploadFile = File(...)):
    """
    이미지 한 장 받아서 YOLO로 추론 후 결과 반환
    """
    image_bytes = await file.read()
    nparr = np.frombuffer(image_bytes, np.uint8)
    img_bgr = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

    if img_bgr is None:
        return {"error": "이미지를 디코딩할 수 없습니다."}

    detections = detector.detect(img_bgr)

    # 일단 상위 confidence 하나만 예시로 반환
    if not detections:
        return {"detections": []}

    # confidence 순으로 정렬
    detections_sorted = sorted(detections, key=lambda x: x["confidence"], reverse=True)

    return {"detections": detections_sorted}
