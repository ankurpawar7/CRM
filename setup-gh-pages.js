import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const distDir = join(__dirname, 'dist');
mkdirSync(distDir, { recursive: true });

// Check if index.html already exists in dist (from build)
const distIndexHtml = join(distDir, 'index.html');
if (existsSync(distIndexHtml)) {
  // Fix paths to be relative for GitHub Pages
  let html = readFileSync(distIndexHtml, 'utf8');
  html = html.replace(/href="\/([^"]+)"/g, 'href="./$1"');
  html = html.replace(/src="\/([^"]+)"/g, 'src="./$1"');
  writeFileSync(distIndexHtml, html);
  console.log('GitHub Pages index.html paths fixed!');
} else {
  // Create index.html if it doesn't exist
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>SmartCRM - Admin & Employee Portal</title>
  <link rel="icon" href="./logo.png">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    #root { min-height: 100vh; }
    .loading { display: flex; justify-content: center; align-items: center; min-height: 100vh; font-size: 20px; color: #142b4a; }
  </style>
</head>
<body>
  <div id="root">
    <div class="loading">Loading SmartCRM...</div>
  </div>
  <script type="module" src="./main.js"></script>
</body>
</html>`;

  writeFileSync(distIndexHtml, html);
  console.log('GitHub Pages index.html created!');
}
