from ultralytics import YOLO
import numpy as np
import cv2

class YoloHandDetector:
    def __init__(self, model_path: str = "yolov8n.pt"):
        # TODO: 나중에 손 전용 커스텀 모델(.pt)로 교체하면 더 좋음
        self.model = YOLO(model_path)

    def detect(self, image_bgr: np.ndarray):
        """
        image_bgr: OpenCV BGR 이미지 (H, W, 3)
        return: 단순화된 detection 결과 리스트
        """
        results = self.model(image_bgr)[0]

        detections = []
        for box in results.boxes:
            cls_id = int(box.cls[0])
            conf = float(box.conf[0])
            x1, y1, x2, y2 = map(float, box.xyxy[0])

            detections.append(
                {
                    "class_id": cls_id,
                    "class_name": self.model.names.get(cls_id, str(cls_id)),
                    "confidence": conf,
                    "bbox": [x1, y1, x2, y2],
                }
            )

        return detections
