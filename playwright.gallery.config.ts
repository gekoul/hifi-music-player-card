import { defineConfig } from '@playwright/test';
import base from './playwright.config';

// The screenshot gallery (`npm run gallery`): same server and browser as the tests, its own folder.
export default defineConfig({ ...base, testDir: 'test/gallery', retries: 1, globalSetup: undefined });
