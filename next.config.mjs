/** @type {import("next").NextConfig} */
const nextConfig = {
  experimental: {
    serverActions: {
      allowedOrigins: ["https://agentic-b829c305.vercel.app", "http://localhost:3000"]
    }
  },
  typescript: {
    ignoreBuildErrors: false
  }
};

export default nextConfig;
