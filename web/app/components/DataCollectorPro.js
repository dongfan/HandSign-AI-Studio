"use client";

import { useRef, useState, useEffect } from "react";

export default function DataCollectorPro() {
  const [gesture, setGesture] = useState("");
  const [capturing, setCapturing] = useState(false);
  const [count, setCount] = useState(0);
  const [mode, setMode] = useState("server"); // "server" or "download"

  const bufferRef = useRef([]); 
  const captureInterval = useRef(null);

  // ---- 캡처 시작 ----
  function startCapture() {
    if (!gesture) {
      alert("제스처 이름을 입력하세요!");
      return;
    }

    bufferRef.current = [];
    setCapturing(true);
    setCount(0);

    captureInterval.current = setInterval(() => {
      const lm = window.__latestLandmarks;
      if (!lm) return;

      const arr = lm.map((p) => [p.x, p.y, p.z]);

      const sample = {
        gesture,
        landmarks: arr,
        timestamp: Date.now()
      };

      bufferRef.current.push(sample);
      setCount((prev) => prev + 1);

      if (bufferRef.current.length >= 100) {
        stopCapture();
        saveData();
      }
    }, 150); // 초당 6~7개의 landmark
  }

  // ---- 캡처 중지 ----
  function stopCapture() {
    clearInterval(captureInterval.current);
    setCapturing(false);
  }

  // ---- 저장 기능 선택 ----
  function saveData() {
    if (mode === "server") {
      saveToServer();
    } else {
      saveToDownload();
    }
  }

  // ---- 서버 저장 ----
  async function saveToServer() {
    const response = await fetch("http://localhost:8000/save-landmark-batch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(bufferRef.current)
    });

    const result = await response.json();
    alert(`서버 저장 완료! (총 ${result.count}개)`);
  }

  // ---- 로컬 다운로드 ----
  function saveToDownload() {
    const blob = new Blob(
      [JSON.stringify(bufferRef.current, null, 2)],
      { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");

    a.href = url;
    a.download = `${gesture}_dataset.json`;
    a.click();

    URL.revokeObjectURL(url);

    alert(`로컬 다운로드 완료! (${bufferRef.current.length}개)`);
  }

  return (
    <div style={{ marginTop: 30, padding: 20, border: "1px solid black" }}>
      <h3>📝 DataCollector Pro — (서버 저장 + JSON 다운로드)</h3>

      <div style={{ marginBottom: 10 }}>
        <input
          type="text"
          placeholder="예: hello / thankyou / iloveyou"
          value={gesture}
          onChange={(e) => setGesture(e.target.value)}
          style={{ padding: 8, width: "60%", marginRight: 12 }}
        />

        <select value={mode} onChange={(e) => setMode(e.target.value)}>
          <option value="server">서버에 저장</option>
          <option value="download">JSON 다운로드</option>
        </select>
      </div>

      {!capturing ? (
        <button
          onClick={startCapture}
          style={{ padding: "8px 16px", background: "green", color: "white" }}
        >
          📸 데이터 수집 시작 (100장)
        </button>
      ) : (
        <button
          onClick={stopCapture}
          style={{ padding: "8px 16px", background: "red", color: "white" }}
        >
          ⛔ 중지
        </button>
      )}

      <p style={{ marginTop: 10 }}>
        진행 상황: <b>{count} / 100</b>
      </p>
    </div>
  );
}
