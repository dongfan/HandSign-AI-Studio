# extract_landmarks.py

import os
import json
from glob import glob

import cv2
import mediapipe as mp
import numpy as np
from tqdm import tqdm

# ✅ 이 경로를 본인 데이터셋 경로에 맞게 수정하세요
DATA_DIR = "/home/df/datasets/asl_alphabet"

# ✅ 결과 저장 경로
OUTPUT_JSON = "asl_landmarks.json"

# 사용할 클래스 (A~Z만)
CLASSES = [chr(ord("A") + i) for i in range(26)]  # ["A", "B", ..., "Z"]

mp_hands = mp.solutions.hands

def extract_landmarks_from_image(image_path):
    """이미지 1장을 읽어서 MediaPipe Hands 랜드마크(21개 x,y,z)를 반환"""
    image = cv2.imread(image_path)
    if image is None:
        return None

    image_rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)

    with mp_hands.Hands(
        static_image_mode=True,
        max_num_hands=1,
        model_complexity=1,
        min_detection_confidence=0.5,
    ) as hands:
        results = hands.process(image_rgb)

        if not results.multi_hand_landmarks:
            return None

        hand_landmarks = results.multi_hand_landmarks[0]

        # 21개 랜드마크 (x,y,z) → 리스트로 변환
        landmarks = []
        for lm in hand_landmarks.landmark:
            landmarks.append([lm.x, lm.y, lm.z])

        # numpy로 바꿔 정규화 수행
        landmarks = np.array(landmarks)  # (21, 3)

        # 간단한 정규화: 중심(평균) 기준 이동 + 길이 스케일링
        # 손 전체 크기에 영향 덜 받도록
        mean = landmarks.mean(axis=0, keepdims=True)
        centered = landmarks - mean

        # 거리 스케일 (L2 norm)
        norm = np.linalg.norm(centered)
        if norm > 0:
            centered /= norm

        # 다시 파이썬 리스트로
        normalized = centered.tolist()  # (21, 3)

        return normalized


def main():
    all_samples = []

    for cls in CLASSES:
        class_dir = os.path.join(DATA_DIR, cls)
        if not os.path.isdir(class_dir):
            print(f"[경고] 폴더 없음, 건너뜀: {class_dir}")
            continue

        # 너무 많으면 일단 클래스당 1000장 정도만 사용 (속도 조절용)
        image_paths = glob(os.path.join(class_dir, "*"))
        image_paths = image_paths[:1000]

        print(f"\n[클래스 {cls}] 이미지 {len(image_paths)}장 처리 중...")

        for img_path in tqdm(image_paths):
            landmarks = extract_landmarks_from_image(img_path)
            if landmarks is None:
                continue

            sample = {
                "label": cls,
                "landmarks": landmarks,  # 21 x 3
            }
            all_samples.append(sample)

    print(f"\n총 수집된 샘플 수: {len(all_samples)}")

    # JSON 저장
    with open(OUTPUT_JSON, "w") as f:
        json.dump(all_samples, f, indent=2)

    print(f"\n✅ 랜드마크 데이터 저장 완료: {OUTPUT_JSON}")


if __name__ == "__main__":
    main()
