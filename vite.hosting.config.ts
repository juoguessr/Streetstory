/** Portable build: no Lovable plugins or asset proxy required. */
import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsconfigPaths from "vite-tsconfig-paths";
import { nitro } from "nitro/vite";
export default defineConfig({
 plugins:[tsconfigPaths(),tanstackStart({server:{entry:"server"}}),nitro({preset:process.env["NITRO_PRESET"] ?? "node-server",output:{publicDir:"dist/client"}}),react(),tailwindcss()],
});
