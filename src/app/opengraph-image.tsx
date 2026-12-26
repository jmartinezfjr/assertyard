import { ImageResponse } from "next/og";
import { LogoLines } from "@/components/marker";
import { BRAND } from "@/lib/brand";

export const alt = `${BRAND.name}: ${BRAND.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function ShareImage() {
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", background: BRAND.graphite, color: "#fff" }}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: 720, paddingLeft: 80, paddingRight: 80 }}>
        <div style={{ fontSize: 40, color: BRAND.yellow }}>{BRAND.name}</div>
        <div style={{ fontSize: 76, lineHeight: 1.05, marginTop: 20, letterSpacing: -2 }}>{BRAND.tagline}</div>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 480, background: BRAND.yellow }}>
        <svg width="420" height="420" viewBox="0 0 100 100">
          {LogoLines()}
        </svg>
      </div>
    </div>,
    size,
  );
}
