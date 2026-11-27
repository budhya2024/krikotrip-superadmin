import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type ProxyOptions } from 'vite'

const AUTH_PROXY_PATH = '/neon-auth'

const createAuthProxy = (upstreamUrl: string): Record<string, ProxyOptions> => {
  const upstream = new URL(upstreamUrl)
  const upstreamPath = upstream.pathname.replace(/\/$/, '')
  return {
    [AUTH_PROXY_PATH]: {
      target: upstream.origin,
      changeOrigin: true,
      secure: true,
      rewrite: (path) => `${upstreamPath}${path.slice(AUTH_PROXY_PATH.length)}`,
    },
  }
}

export default defineConfig(({ mode }) => {
  const fileEnv = loadEnv(mode, process.cwd(), '')
  const upstreamUrl = process.env.NEON_AUTH_BASE_URL ?? fileEnv.NEON_AUTH_BASE_URL
  if (!upstreamUrl) {
    throw new Error('NEON_AUTH_BASE_URL must be set so the admin can proxy Neon Auth on its own origin')
  }
  const proxy = createAuthProxy(upstreamUrl)

  return {
    plugins: [react(), tailwindcss()],
    server: { proxy },
    preview: { proxy },
  }
})
