import { ImageResponse } from "next/og";

export const alt = "Tukasa Salon · Unisex salon in Chembur, Mumbai";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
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
          background: "radial-gradient(circle at 80% 30%, #3a2f25 0%, #191817 60%)",
          color: "#F1EADF",
          fontFamily: "serif",
        }}
      >
        <div style={{ fontSize: 26, letterSpacing: 10, color: "#C9AD88", textTransform: "uppercase", fontFamily: "sans-serif" }}>
          Chembur · Mumbai
        </div>
        <div style={{ fontSize: 112, marginTop: 24, lineHeight: 1 }}>Tukasa Salon</div>
        <div style={{ fontSize: 40, marginTop: 28, color: "#E4D5BE", fontStyle: "italic" }}>Hair, beauty, makeup and nails.</div>
        <div style={{ display: "flex", marginTop: 56, height: 2, width: 160, background: "#B58A48" }} />
      </div>
    ),
    size,
  );
}
