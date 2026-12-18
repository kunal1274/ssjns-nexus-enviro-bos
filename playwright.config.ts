import {defineConfig,devices} from '@playwright/test';
export default defineConfig({testDir:'./tests/e2e',workers:1,use:{baseURL:'http://localhost:5173',...devices['Desktop Chrome'],screenshot:'only-on-failure',trace:'retain-on-failure'},reporter:'list'});
