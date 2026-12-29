import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return { name: "Pencil and Brush", short_name: "Pencil and Brush", description: "Draw on real paper. It sees your page, hears you and talks you through it, in 11 languages.", start_url: "/", display: "standalone", background_color: "#f8f9fc", theme_color: "#f8f9fc", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }] };
}
