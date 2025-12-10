"use client";

import { useState, useEffect } from "react";
import HandTracker from "./components/HandTracker";
import DataCollectorPro from "./components/DataCollectorPro";

export default function Home() {
  const [aslChar, setAslChar] = useState("-");
  const [word, setWord] = useState("");

  // ============================================================
  // 🔄 ASL 실시간 예측 (0.3초마다 FastAPI 호출)
  // ============================================================
  useEffect(() => {
    const interval = setInterval(async () => {
      if (!window.__latestLandmarks) return;

      try {
        const res = await fetch("http://localhost:8000/predict-asl", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            landmarks: window.__latestLandmarks
          })
        });

        const data = await res.json();
        setAslChar(data.label);

      } catch (err) {
        console.error("ASL 예측 오류:", err);
      }

    }, 300);

    return () => clearInterval(interval);
  }, []);

  // ============================================================
  // 🧩 알파벳 확정 기능 (동일 알파벳 유지되면 글자로 입력)
  // ============================================================
  useEffect(() => {
    if (aslChar === "-" || !aslChar) return;

    // 같은 글자 1초 유지 시 단어에 추가 가능하게 만들 수 있음
    // 향후 필요 시 안정화 알고리즘 추가

  }, [aslChar]);

  return (
    <main style={{ padding: 20 }}>
      <h1>수어 번역(ASL) 테스트 페이지</h1>

      {/* =============================================== */}
      {/*  🖐 인식된 알파벳 표시 */}
      {/* =============================================== */}
      <h2 style={{ marginTop: 40 }}>🖐 실시간 ASL 인식 결과</h2>

      <div
        style={{
          fontSize: "60px",
          width: "150px",
          height: "150px",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#4A90E2",
          color: "white",
          borderRadius: "15px",
          marginBottom: "20px",
          fontWeight: "bold",
        }}
      >
        {aslChar}
      </div>

      <h3>현재 단어: {word}</h3>

      {/* =============================================== */}
      {/*  📷 실시간 손 인식 */}
      {/* =============================================== */}
      <h2 style={{ marginTop: 40 }}>📷 실시간 손 인식 (MediaPipe Hands)</h2>
      <HandTracker />
      <DataCollectorPro />

    </main>
  );
}
