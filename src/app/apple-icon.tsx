import { ImageResponse } from "next/og";
import { LogoLines } from "@/components/marker";
import { BRAND } from "@/lib/brand";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// The phone rounds the corners itself, so the colour fills the square.
export default function AppleIcon() {
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", background: BRAND.yellow }}>
      <svg width="180" height="180" viewBox="0 0 100 100">
        {LogoLines()}
      </svg>
    </div>,
    size,
  );
}
