"use client";

import { useEffect, useRef, useState } from "react";

export default function WebcamComponent() {
  const videoRef = useRef(null);

  // 상태 관리
  const [isMirrored, setIsMirrored] = useState(true);
  const [brightness, setBrightness] = useState(100);

  useEffect(() => {
    async function enableCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.error("카메라 접근 실패:", err);
        alert("카메라 권한을 허용해주세요!");
      }
    }

    enableCamera();
  }, []);

  return (
    <div style={{ marginTop: "20px" }}>
      {/* 웹캠 영상 */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        style={{
          width: "480px",
          height: "360px",
          borderRadius: "10px",
          border: "2px solid #4A90E2",
          transform: isMirrored ? "scaleX(-1)" : "scaleX(1)",  // 좌우반전 적용
          filter: `brightness(${brightness}%)`,                 // 밝기 적용
          transition: "all 0.2s ease",
        }}
      />

      {/* 버튼 및 슬라이더 UI */}
      <div style={{ marginTop: "15px" }}>
        {/* 좌우 반전 버튼 */}
        <button
          onClick={() => setIsMirrored(!isMirrored)}
          style={{
            padding: "8px 16px",
            marginRight: "10px",
            backgroundColor: "#4A90E2",
            color: "white",
            border: "none",
            borderRadius: "6px",
            cursor: "pointer",
          }}
        >
          {isMirrored ? "좌우반전 끄기" : "좌우반전 켜기"}
        </button>

        {/* 밝기 조절 */}
        <label style={{ marginLeft: "5px", fontWeight: "bold" }}>
          밝기: {brightness}%
        </label>
        <input
          type="range"
          min="50"
          max="120"
          value={brightness}
          onChange={(e) => setBrightness(e.target.value)}
          style={{ marginLeft: "10px", verticalAlign: "middle" }}
        />
      </div>
    </div>
  );
}
