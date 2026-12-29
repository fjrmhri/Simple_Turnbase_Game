import { defineConfig } from 'playwright/test';

const PORT = 5198;
export const BENDERA = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'];
const chrome = { executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome' };

export default defineConfig({
  testDir: 'uji/tampilan',
  testMatch: '**/*.spec.js',
  outputDir: 'hasil-uji/playwright',
  fullyParallel: true,
  workers: Number(process.env.PEKERJA || 3),
  timeout: 240000,
  reporter: [['list']],
  use: { baseURL: `http://127.0.0.1:${PORT}/`, viewport: { width: 1280, height: 800 }, trace: 'off' },
  projects: [
    { name: 'suara', testIgnore: '**/blokir.spec.js', use: { launchOptions: { ...chrome, args: [...BENDERA, '--autoplay-policy=no-user-gesture-required'] } } },
    { name: 'tanpa-izin-suara', testMatch: '**/blokir.spec.js', use: { launchOptions: { ...chrome, args: BENDERA } } },
  ],
  webServer: { command: `npx vite build --outDir hasil-uji/dist --emptyOutDir && npx vite preview --outDir hasil-uji/dist --port ${PORT} --strictPort`, url: `http://127.0.0.1:${PORT}/`, reuseExistingServer: !process.env.CI, timeout: 60000 },
});
