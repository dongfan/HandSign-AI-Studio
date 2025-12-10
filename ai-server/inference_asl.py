# inference_asl.py

import joblib
import numpy as np
import os

# 프로젝트 루트 기준으로 models 폴더 경로 정의
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_PATH = os.path.join(BASE_DIR, "models", "asl_model.pkl")

print("🔄 ASL 모델 로딩 중...")
model = joblib.load(MODEL_PATH)
print("✅ ASL 모델 로드 완료")

def predict_asl(landmarks):
    """
    landmarks: 21개의 [x, y, z] 리스트
    return: (label, confidence)
    """

    arr = np.array(landmarks).reshape(-1)  # (63,)
    pred = model.predict([arr])[0]

    # confidence 계산
    proba_fn = getattr(model.named_steps["clf"], "predict_proba", None)
    confidence = 0.0

    if proba_fn is not None:
        proba = proba_fn([arr])[0]
        idx = list(model.classes_).index(pred)
        confidence = float(proba[idx])

    return pred, confidence
