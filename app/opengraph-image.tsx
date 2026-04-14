import { ImageResponse } from "next/og";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: "#f7f7f5",
          color: "#0f172a",
          fontFamily: "system-ui",
        }}
      >
        <div style={{ fontSize: 64, fontWeight: 700, letterSpacing: "0.02em" }}>Mozae</div>
        <div style={{ marginTop: 18, fontSize: 30, color: "#334155" }}>트렌디한 남성 패션 셀렉션</div>
      </div>
    ),
    {
      ...size,
    },
  );
}
