import http from 'http';
import { BrowserWindow } from 'electron';

let authServer: http.Server | null = null;
let currentPort = 49152;

const SUCCESS_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>MiniCheck Signed In</title>
  <style>
    :root {
      color-scheme: dark;
    }
    body {
      background: #14141b;
      color: #e8e8e2;
      font-family: "IBM Plex Sans", system-ui, -apple-system, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      margin: 0;
      padding: 16px;
      box-sizing: border-box;
    }
    .card {
      text-align: center;
      padding: 36px 28px;
      background: #1c1c26;
      border-radius: 10px;
      border: 1px solid rgba(255, 255, 255, 0.08);
      box-shadow: 0 18px 36px -18px rgba(0, 0, 0, 0.72);
      max-width: 360px;
      width: 100%;
    }
    .icon-box {
      width: 36px;
      height: 36px;
      background: #506384;
      color: #f2f4f8;
      border-radius: 6px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 18px;
      font-size: 18px;
      font-weight: 600;
    }
    h1 {
      margin: 0 0 8px 0;
      font-size: 20px;
      font-weight: 500;
      letter-spacing: -0.02em;
    }
    p {
      color: #a2a5b2;
      font-size: 14px;
      line-height: 1.5;
      margin: 0;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="icon-box">&#10003;</div>
    <h1>Signed in</h1>
    <p>You can close this tab and return to MiniCheck.</p>
  </div>
  <script>
    try {
      window.location.href = 'minicheck://auth-callback' + window.location.search;
    } catch (e) {}
  </script>
</body>
</html>`;

export function startAuthServer(mainWindow: BrowserWindow): Promise<number> {
  return new Promise((resolve) => {
    if (authServer) {
      resolve(currentPort);
      return;
    }

    const tryListen = (port: number) => {
      const server = http.createServer((req, res) => {
        const reqUrl = req.url || '';
        if (
          reqUrl.includes('/sso-callback') ||
          reqUrl.includes('/auth-callback') ||
          reqUrl.startsWith('/?')
        ) {
          res.writeHead(200, {
            'Content-Type': 'text/html; charset=utf-8',
            'Access-Control-Allow-Origin': '*',
          });
          res.end(SUCCESS_HTML);

          // Broadcast callback url to renderer so UI updates in background
          const fullUrl = `http://127.0.0.1:${port}${reqUrl}`;
          mainWindow.webContents.send('auth:sso-callback', fullUrl);
        } else {
          res.writeHead(404, { 'Content-Type': 'text/plain' });
          res.end('Not Found');
        }
      });

      server.on('error', () => {
        if (port < 49160) {
          tryListen(port + 1);
        } else {
          resolve(currentPort);
        }
      });

      server.listen(port, '127.0.0.1', () => {
        authServer = server;
        currentPort = port;
        resolve(port);
      });
    };

    tryListen(currentPort);
  });
}

export function stopAuthServer(): void {
  if (authServer) {
    authServer.close();
    authServer = null;
  }
}

export function getAuthPort(): number {
  return currentPort;
}
