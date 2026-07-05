'use strict';

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const envPath = path.join(root, '.env.local');
const configPath = path.join(root, 'js', 'config.js');

function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};

  const env = {};
  const lines = fs.readFileSync(filePath, 'utf8').split('\n');

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const separator = trimmed.indexOf('=');
    if (separator === -1) continue;

    const key = trimmed.slice(0, separator).trim();
    const value = trimmed.slice(separator + 1).trim();
    env[key] = value;
  }

  return env;
}

function loadEnv() {
  const fromFile = parseEnvFile(envPath);
  const required = ['SUPABASE_URL', 'SUPABASE_ANON_KEY', 'TRACKER_PASSWORD'];

  const env = {};
  for (const key of required) {
    env[key] = process.env[key] || fromFile[key];
  }

  return env;
}

const env = loadEnv();
const required = ['SUPABASE_URL', 'SUPABASE_ANON_KEY', 'TRACKER_PASSWORD'];
const missing = required.filter((key) => !env[key]);

if (missing.length) {
  console.error(`Missing env vars: ${missing.join(', ')}`);
  console.error('Set them in Vercel or in .env.local for local development.');
  process.exit(1);
}

function escapeJsString(value) {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

const config = `// Auto-generated — run: npm run config
const SUPABASE_URL = '${escapeJsString(env.SUPABASE_URL)}';
const SUPABASE_ANON_KEY = '${escapeJsString(env.SUPABASE_ANON_KEY)}';

const TRACKER_PASSWORD = '${escapeJsString(env.TRACKER_PASSWORD)}';
`;

fs.writeFileSync(configPath, config);
console.log('Updated js/config.js');
