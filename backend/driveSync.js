const fs = require('fs');
const path = require('path');
const http = require('http');
const { google } = require('googleapis');
const { exec } = require('child_process');

const DATA_DIR = process.env.ELECTRON_APP_DATA || __dirname;
const VAULTS_DIR = path.join(DATA_DIR, 'vaults');
const AUTH_PORT = 51731;
const FIXED_REDIRECT_URI = `http://127.0.0.1:${AUTH_PORT}`;

function resolveCredentialsPath() {
  const candidates = [
    path.join(DATA_DIR, 'oauth_credentials.json'),
    path.join(DATA_DIR, 'credentials.json'),
    path.join(__dirname, 'oauth_credentials.json'),
    path.join(__dirname, 'credentials.json'),
    path.join(process.cwd(), 'oauth_credentials.json'),
    path.join(process.cwd(), 'credentials.json')
  ];

  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

const TOKEN_PATH = path.join(DATA_DIR, 'token.json');
const LOCAL_TOKEN_PATH = path.join(__dirname, 'token.json');
const SCOPES = ['https://www.googleapis.com/auth/drive'];

let cachedOAuth2Client = null;
let isAuthenticating = false;

function openBrowser(url) {
  const startCmd = process.platform === 'win32' ? 'start ""' : 'xdg-open';
  exec(`${startCmd} "${url}"`);
}

function wipeCorruptedTokens() {
  cachedOAuth2Client = null;
  try { if (fs.existsSync(TOKEN_PATH)) fs.unlinkSync(TOKEN_PATH); } catch (e) {}
  try { if (fs.existsSync(LOCAL_TOKEN_PATH)) fs.unlinkSync(LOCAL_TOKEN_PATH); } catch (e) {}
  console.log('🧹 [Drive Auth] Token-ul invalid a fost sters pentru regenerare.');
}

async function getOAuth2Client() {
  if (cachedOAuth2Client) return cachedOAuth2Client;

  const credPath = resolveCredentialsPath();
  if (!credPath) return null;

  let content;
  try {
    content = JSON.parse(fs.readFileSync(credPath, 'utf8'));
  } catch (err) {
    return null;
  }

  const keys = content.installed || content.web;
  if (!keys) return null;

  let rawToken = null;
  if (fs.existsSync(TOKEN_PATH)) {
    rawToken = fs.readFileSync(TOKEN_PATH, 'utf8');
  } else if (fs.existsSync(LOCAL_TOKEN_PATH)) {
    rawToken = fs.readFileSync(LOCAL_TOKEN_PATH, 'utf8');
    try {
      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(TOKEN_PATH, rawToken);
    } catch (e) {}
  }

  if (rawToken) {
    try {
      const token = JSON.parse(rawToken);
      const oauth2Client = new google.auth.OAuth2(
        keys.client_id,
        keys.client_secret,
        FIXED_REDIRECT_URI
      );
      oauth2Client.setCredentials(token);

      oauth2Client.on('tokens', (newTokens) => {
        const merged = { ...token, ...newTokens };
        try {
          fs.writeFileSync(TOKEN_PATH, JSON.stringify(merged, null, 2));
          fs.writeFileSync(LOCAL_TOKEN_PATH, JSON.stringify(merged, null, 2));
        } catch (e) {}
      });

      cachedOAuth2Client = oauth2Client;
      return cachedOAuth2Client;
    } catch (err) {
      wipeCorruptedTokens();
    }
  }

  if (isAuthenticating) return null;
  isAuthenticating = true;

  return new Promise((resolve) => {
    const oauth2Client = new google.auth.OAuth2(
      keys.client_id,
      keys.client_secret,
      FIXED_REDIRECT_URI
    );

    const server = http.createServer(async (req, res) => {
      try {
        const reqUrl = new URL(req.url, FIXED_REDIRECT_URI);
        const code = reqUrl.searchParams.get('code');

        if (code) {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(`
            <div style="font-family:sans-serif; text-align:center; padding:50px; background:#090d16; color:#fff;">
              <h1 style="color:#10b981; font-size:32px;">Autentificare Reusita!</h1>
              <p style="font-size:18px; color:#94a3b8;">Te poti intoarce in aplicatia BADGER.</p>
            </div>
          `);

          const { tokens } = await oauth2Client.getToken(code);
          oauth2Client.setCredentials(tokens);

          try {
            if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
            fs.writeFileSync(TOKEN_PATH, JSON.stringify(tokens, null, 2));
            fs.writeFileSync(LOCAL_TOKEN_PATH, JSON.stringify(tokens, null, 2));
          } catch (e) {}

          cachedOAuth2Client = oauth2Client;
          setTimeout(() => server.close(), 1000);
          isAuthenticating = false;
          resolve(cachedOAuth2Client);
        }
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('Eroare autentificare.');
        setTimeout(() => server.close(), 1000);
        isAuthenticating = false;
        resolve(null);
      }
    });

    server.listen(AUTH_PORT, '127.0.0.1', () => {
      const authUrl = oauth2Client.generateAuthUrl({
        access_type: 'offline',
        prompt: 'consent',
        scope: SCOPES,
      });
      openBrowser(authUrl);
    });

    server.on('error', () => {
      isAuthenticating = false;
      resolve(null);
    });
  });
}

function getUserDbInfo(userId) {
  const uId = userId || 1;
  const fileName = `badger_vault_user_${uId}.db`;
  const localPath = path.join(VAULTS_DIR, `financiar_user_${uId}.db`);
  return { fileName, localPath };
}

// 1. PUSH: Urcă doar baza de date a contului activ
async function syncToDrive(userId) {
  if (!userId) return false;
  const auth = await getOAuth2Client();
  if (!auth) return false;

  const { fileName, localPath } = getUserDbInfo(userId);
  const drive = google.drive({ version: 'v3', auth });

  try {
    if (!fs.existsSync(localPath)) return false;

    const res = await drive.files.list({
      q: `name = '${fileName}' and trashed = false`,
      fields: 'files(id, name)',
      spaces: 'drive',
    });

    const media = {
      mimeType: 'application/x-sqlite3',
      body: fs.createReadStream(localPath),
    };

    if (res.data.files && res.data.files.length > 0) {
      const fileId = res.data.files[0].id;
      await drive.files.update({ fileId, media });
      console.log(`☁️ [Drive Sync] Baza contului #${userId} actualizata pe Drive.`);
    } else {
      await drive.files.create({
        requestBody: { name: fileName, mimeType: 'application/x-sqlite3' },
        media,
      });
      console.log(`☁️ [Drive Sync] Baza contului #${userId} creata pe Drive.`);
    }
    return true;
  } catch (error) {
    if (error.message && error.message.includes('invalid_grant')) {
      wipeCorruptedTokens();
    }
    return false;
  }
}

// 2. PULL: Descarcă la conectare doar baza contului respectiv
async function pullFromDrive(userId) {
  if (!userId) return false;
  const auth = await getOAuth2Client();
  if (!auth) return false;

  const { fileName, localPath } = getUserDbInfo(userId);
  const drive = google.drive({ version: 'v3', auth });

  try {
    const res = await drive.files.list({
      q: `name = '${fileName}' and trashed = false`,
      fields: 'files(id, name, modifiedTime)',
      spaces: 'drive',
    });

    if (!res.data.files || res.data.files.length === 0) return false;

    const driveFile = res.data.files[0];
    const driveModifiedTime = new Date(driveFile.modifiedTime).getTime();

    if (fs.existsSync(localPath)) {
      const localStats = fs.statSync(localPath);
      if (localStats.mtime.getTime() >= driveModifiedTime) return true;
    }

    const dest = fs.createWriteStream(localPath);
    const fileStream = await drive.files.get(
      { fileId: driveFile.id, alt: 'media' },
      { responseType: 'stream' }
    );

    await new Promise((resolve, reject) => {
      fileStream.data
        .pipe(dest)
        .on('finish', () => {
          fs.utimesSync(localPath, new Date(), new Date(driveModifiedTime));
          console.log(`🎉 [Drive Pull] Baza contului #${userId} descarcata de pe Drive.`);
          resolve();
        })
        .on('error', reject);
    });

    return true;
  } catch (error) {
    if (error.message && error.message.includes('invalid_grant')) {
      wipeCorruptedTokens();
    }
    return false;
  }
}

module.exports = { syncToDrive, pullFromDrive };