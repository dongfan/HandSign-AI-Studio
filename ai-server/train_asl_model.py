# train_asl_model.py

import json
import numpy as np

from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import Pipeline
from sklearn.metrics import classification_report, accuracy_score
import joblib

INPUT_JSON = "asl_landmarks.json"

import os

# 프로젝트 루트 기준으로 models 폴더 경로 정의
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_PATH = os.path.join(BASE_DIR, "models", "asl_model.pkl")



def load_dataset(path):
    with open(path, "r") as f:
        data = json.load(f)

    X = []
    y = []

    for sample in data:
        label = sample["label"]
        landmarks = sample["landmarks"]  # (21, 3)

        # (21, 3) → (63,) 벡터로 펼치기
        arr = np.array(landmarks).reshape(-1)  # 63차원

        X.append(arr)
        y.append(label)

    X = np.array(X)
    y = np.array(y)

    return X, y


def main():
    print(f"📂 데이터 로드 중: {INPUT_JSON}")
    X, y = load_dataset(INPUT_JSON)
    print(f"샘플 수: {len(X)}, 특성 차원: {X.shape[1]}")

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    # 스케일러 + KNN 분류기
    model = Pipeline(
        steps=[
            ("scaler", StandardScaler()),
            ("clf", KNeighborsClassifier(n_neighbors=5)),
        ]
    )

    print("🚀 모델 학습 중...")
    model.fit(X_train, y_train)

    print("🔍 테스트 평가 중...")
    y_pred = model.predict(X_test)
    acc = accuracy_score(y_test, y_pred)
    print(f"\n✅ 테스트 정확도: {acc * 100:.2f}%\n")
    print(classification_report(y_test, y_pred))

    joblib.dump(model, OUTPUT_MODEL)
    print(f"\n💾 모델 저장 완료: {OUTPUT_MODEL}")


if __name__ == "__main__":
    main()
