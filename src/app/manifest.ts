import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return { name: "Pencil and Brush", short_name: "Pencil and Brush", description: "Learn the basic techniques of art, and get better step by step, with live guidance in your own language.", start_url: "/", display: "standalone", background_color: "#f5f5f5", theme_color: "#f5f5f5", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }] };
}
