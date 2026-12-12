const { google } = require('googleapis');
const http = require('http');
const url = require('url');
const fs = require('fs');
const path = require('path');

const creds = require('./oauth_credentials.json').installed || require('./oauth_credentials.json').web;

const oauth2Client = new google.auth.OAuth2(
  creds.client_id,
  creds.client_secret,
  'http://localhost:3001/oauth2callback'
);

const authUrl = oauth2Client.generateAuthUrl({
  access_type: 'offline',
  scope: ['https://www.googleapis.com/auth/drive.file'],
  prompt: 'consent'
});

console.log('\n🔗 Deschide acest link în browser pentru a autoriza accesul:\n');
console.log(authUrl);

const server = http.createServer(async (req, res) => {
  if (req.url.startsWith('/oauth2callback')) {
    const qs = new url.URL(req.url, 'http://localhost:3001').searchParams;
    const code = qs.get('code');
    res.end('✅ Autorizare reusita! Poti inchide aceasta fereastra si sa revii in terminal.');
    server.close();

    const { tokens } = await oauth2Client.getToken(code);
    fs.writeFileSync(path.join(__dirname, 'token.json'), JSON.stringify(tokens, null, 2));
    console.log('\n🎉 Token-ul a fost salvat cu succes in token.json!\n');
  }
}).listen(3001);