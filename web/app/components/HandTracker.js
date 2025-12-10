"use client";

import { useEffect, useRef, useState } from "react";

export default function HandTracker() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  // 항상 좌우 반전된 "거울 모드" 고정
  const isMirrored = true;

  // UI용 밝기 값 (슬라이더 표시)
  const [brightnessUI, setBrightnessUI] = useState(100);
  // 실제 그리기용 밝기 값 (ref는 루프에서 사용, 리렌더 최소화)
  const brightnessRef = useRef(100);

  // 토글 상태 (UI용)
  const [useMediaPipe, setUseMediaPipe] = useState(true);
  const [useYOLO, setUseYOLO] = useState(false);
  const [running, setRunning] = useState(true);

  // 루프에서 참조할 최신 상태 (ref)
  const mediaRef = useRef(true);
  const yoloRef = useRef(false);
  const runningRef = useRef(true);

  // YOLO 호출 주기 (ms)
  const YOLO_INTERVAL = 300;
  const lastYoloTimeRef = useRef(0);

  // ---------------------------
  // 초기 1회만 실행: 스크립트 로딩 + 카메라 설정 + 루프 시작
  // ---------------------------
  useEffect(() => {
    loadEverything();
  }, []);

  async function loadEverything() {
    // MediaPipe 스크립트 로드
    await loadScript(
      "https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js"
    );
    await loadScript(
      "https://cdn.jsdelivr.net/npm/@mediapipe/drawing_utils/drawing_utils.js"
    );
    await loadScript(
      "https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js"
    );

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    // 카메라 시작
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 480, height: 360 },
      audio: false,
    });

    video.srcObject = stream;

    video.onloadedmetadata = () => {
      video.play();
      startProcessing(video, canvas, ctx);
    };
  }

  // ---------------------------
  // MediaPipe Hands + 메인 루프
  // ---------------------------
  function startProcessing(video, canvas, ctx) {
    const hands = new window.Hands({
      locateFile: (file) =>
        `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
    });

    hands.setOptions({
      maxNumHands: 2,
      modelComplexity: 1,
      minDetectionConfidence: 0.6,
      minTrackingConfidence: 0.6,
    });

    hands.onResults((results) => {
      window.__latestLandmarks = results.multiHandLandmarks
      ? results.multiHandLandmarks[0]
      : null;

      drawScene(video, canvas, ctx, results);
    });

    async function processLoop() {
      if (!runningRef.current) {
        requestAnimationFrame(processLoop);
        return;
      }

      // MediaPipe로 손 추적 (항상 돌리고, 그릴지 여부만 mediaRef로 제어)
      try {
        await hands.send({ image: video });
      } catch (e) {
        console.error("MediaPipe 처리 중 오류:", e);
      }

      // YOLO 주기적 호출
      const now = performance.now();
      if (yoloRef.current && now - lastYoloTimeRef.current > YOLO_INTERVAL) {
        lastYoloTimeRef.current = now;
        sendYOLOFrame(video);
      }

      requestAnimationFrame(processLoop);
    }

    processLoop();
  }

  // ---------------------------
  // YOLO 서버로 프레임 전송 (Offscreen 캔버스 사용)
  // ---------------------------
  async function sendYOLOFrame(video) {
    if (!video.videoWidth || !video.videoHeight) return;

    const offCanvas = document.createElement("canvas");
    offCanvas.width = video.videoWidth;
    offCanvas.height = video.videoHeight;
    const offCtx = offCanvas.getContext("2d");

    // 원본(비반전) 프레임 캡처
    offCtx.drawImage(video, 0, 0, offCanvas.width, offCanvas.height);

    offCanvas.toBlob(
      async (blob) => {
        if (!blob) return;

        const formData = new FormData();
        formData.append("file", blob, "frame.jpg");

        try {
          const res = await fetch("http://localhost:8000/detect", {
            method: "POST",
            body: formData,
          });

          const data = await res.json();
          // YOLO 결과를 전역에 저장 (렌더링 때 사용)
          window.__yoloResult = data.detections || [];
        } catch (err) {
          console.error("YOLO 서버 요청 실패:", err);
        }
      },
      "image/jpeg",
      0.8
    );
  }

  // ---------------------------
  // 실제 그리기 (웹캠 + 랜드마크 + YOLO 박스)
  // ---------------------------
  function drawScene(video, canvas, ctx, results) {
    const W = canvas.width;
    const H = canvas.height;

    ctx.clearRect(0, 0, W, H);

    // 1) 좌우 반전된 웹캠 + MediaPipe 랜드마크
    ctx.save();
    ctx.translate(W, 0);
    ctx.scale(-1, 1); // 거울 모드
    ctx.filter = `brightness(${brightnessRef.current}%)`;

    // 웹캠 영상
    ctx.drawImage(video, 0, 0, W, H);

    // MediaPipe 랜드마크 (원할 때만)
    if (mediaRef.current && results.multiHandLandmarks) {
      for (const landmarks of results.multiHandLandmarks) {
        window.drawConnectors(ctx, landmarks, window.HAND_CONNECTIONS, {
          color: "#00FFAA",
          lineWidth: 2,
        });
        window.drawLandmarks(ctx, landmarks, {
          color: "#FF0066",
          lineWidth: 1,
        });
      }
    }

    ctx.restore();

    // 2) YOLO 박스 & 라벨 (일반 좌표계에서, 하지만 좌우 미러 보정)
    const yoloResults = window.__yoloResult || [].filter(
      (det) => det.class_name == "hand"
    );

    if (yoloRef.current && yoloResults.length > 0) {
      ctx.save();
      ctx.filter = `brightness(${brightnessRef.current}%)`;

      yoloResults.forEach((det) => {
        let [x1, y1, x2, y2] = det.bbox;

        // 원본 좌표(비반전) → 좌우 반전된 화면 기준 좌표로 변환
        const mx1 = W - x2;
        const mx2 = W - x1;

        // 박스 그리기
        ctx.strokeStyle = "yellow";
        ctx.lineWidth = 3;
        ctx.strokeRect(mx1, y1, mx2 - mx1, y2 - y1);

        // 라벨 텍스트 (정상 방향)
        ctx.fillStyle = "yellow";
        ctx.font = "14px Arial";
        ctx.fillText(
          `${det.class_name} ${det.confidence.toFixed(2)}`,
          mx1,
          y1 - 5
        );
      });

      ctx.restore();
    }
  }

  // ---------------------------
  // 스크립트 로더
  // ---------------------------
  function loadScript(src) {
    return new Promise((resolve) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = resolve;
      document.body.appendChild(s);
    });
  }

  // ---------------------------
  // 토글 핸들러들 (state + ref 동기화)
  // ---------------------------
  const handleToggleRunning = () => {
    setRunning((prev) => {
      const next = !prev;
      runningRef.current = next;
      return next;
    });
  };

  const handleToggleMediaPipe = () => {
    setUseMediaPipe((prev) => {
      const next = !prev;
      mediaRef.current = next;
      return next;
    });
  };

  const handleToggleYOLO = () => {
    setUseYOLO((prev) => {
      const next = !prev;
      yoloRef.current = next;
      return next;
    });
  };

  const handleBrightnessChange = (e) => {
    const val = Number(e.target.value);
    setBrightnessUI(val);
    brightnessRef.current = val;
  };

  // ---------------------------
  // JSX 렌더링
  // ---------------------------
  return (
    <div style={{ marginTop: 20 }}>
      <canvas
        ref={canvasRef}
        width={480}
        height={360}
        style={{ borderRadius: 10, border: "2px solid #4A90E2" }}
      />

      {/* 실제 카메라 영상은 숨김. 캔버스에만 렌더링 */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        style={{ display: "none" }}
      />

      <div style={{ marginTop: 20 }}>
        <button onClick={handleToggleRunning}>
          {running ? "🔴 인식 끄기" : "🟢 인식 켜기"}
        </button>

        <button
          onClick={handleToggleMediaPipe}
          style={{ marginLeft: 10 }}
        >
          {useMediaPipe ? "MediaPipe 끄기" : "MediaPipe 켜기"}
        </button>

        <button
          onClick={handleToggleYOLO}
          style={{ marginLeft: 10 }}
        >
          {useYOLO ? "YOLO 끄기" : "YOLO 켜기"}
        </button>

        <br />
        <br />

        <label>밝기: {brightnessUI}%</label>
        <input
          type="range"
          min="50"
          max="200"
          value={brightnessUI}
          onChange={handleBrightnessChange}
          style={{ marginLeft: 10 }}
        />
      </div>
    </div>
  );
}
