import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Student Washroom Access",
    short_name: "Washroom",
    description: "QR washroom access system",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f7fb",
    theme_color: "#0b1220",
  };
}
