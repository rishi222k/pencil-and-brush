import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return { name: "Plainsight", short_name: "Plainsight", start_url: "/", display: "standalone", background_color: "#f5f5f5", theme_color: "#f5f5f5", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }] };
}
