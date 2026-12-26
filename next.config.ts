import type { NextConfig } from "next";
import { withTonette } from "tonette/next";

// NEXT_PUBLIC_BASE: "" on its own domain, "/repo-name" on GitHub Pages.
const base = process.env.NEXT_PUBLIC_BASE ?? "";
const config: NextConfig = {
  output: "export",
  basePath: base.startsWith("/") ? base : "",
  images: { unoptimized: true },
  devIndicators: false,
};

// While developing, this lets the sound panel save into the code. It does nothing in a build.
export default withTonette(config);
