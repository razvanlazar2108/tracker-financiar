const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const { syncToDrive, pullFromDrive } = require('./driveSync');
const path = require('path');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

// Funcții native de hashing securizat fără dependențe externe (PBKDF2)
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, originalHash] = storedHash.split(':');
  const hash = crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(originalHash, 'hex'));
}

async function startServer() {
  await db.getAuthDb();

  const updateProiectTimestamp = async (proiectId) => {
    if (!proiectId) return;
    try {
      await db.run(`UPDATE proiecte SET updated_at = ? WHERE id = ?`, [Date.now(), Number(proiectId)]);
    } catch (e) {}
  };

  // ==========================================
  // RUTE AUTENTIFICARE & RESETARE PAROLĂ
  // ==========================================
  app.post('/api/auth/register', async (req, res) => {
    try {
      const { username, email, password } = req.body;
      if (!username || !email || !password) {
        return res.status(400).json({ error: 'Numele de utilizator, emailul și parola sunt obligatorii.' });
      }
      if (String(username).trim().length < 3) {
        return res.status(400).json({ error: 'Numele de utilizator trebuie să aibă minim 3 caractere.' });
      }
      if (password.length < 4) {
        return res.status(400).json({ error: 'Parola trebuie să aibă minim 4 caractere.' });
      }

      const cleanUsername = String(username).trim();
      const cleanEmail = String(email).trim().toLowerCase();
      const auth = await db.getAuthDb();

      const existent = await auth.get(
        `SELECT id, email, username FROM users WHERE LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?)`,
        [cleanEmail, cleanUsername]
      );
      if (existent) {
        if (existent.email && existent.email.toLowerCase() === cleanEmail) {
          return res.status(400).json({ error: 'Există deja un cont cu acest email.' });
        }
        return res.status(400).json({ error: 'Acest nume de utilizator este deja folosit.' });
      }

      const hash = hashPassword(password);

      const result = await auth.run(
        `INSERT INTO users (username, email, password_hash, created_at) VALUES (?, ?, ?, ?)`,
        [cleanUsername, cleanEmail, hash, Date.now()]
      );

      const userId = result.lastInsertRowid;
      await db.switchUserDb(userId);

      pullFromDrive(userId).catch(err => console.error('[Drive Pull Background]:', err));

      res.json({ id: userId, username: cleanUsername, email: cleanEmail, message: 'Cont creat cu succes!' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const { identifier, email, password } = req.body;
      const loginId = identifier || email;

      if (!loginId || !password) {
        return res.status(400).json({ error: 'Introdu utilizatorul sau emailul și parola.' });
      }

      const cleanId = String(loginId).trim();
      const auth = await db.getAuthDb();

      const user = await auth.get(
        `SELECT * FROM users WHERE LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?)`,
        [cleanId, cleanId]
      );
      if (!user) {
        return res.status(401).json({ error: 'Utilizator/email sau parolă incorectă.' });
      }

      const match = verifyPassword(password, user.password_hash);
      if (!match) {
        return res.status(401).json({ error: 'Utilizator/email sau parolă incorectă.' });
      }

      await db.switchUserDb(user.id);
      pullFromDrive(user.id).catch(err => console.error('[Drive Pull Background]:', err));

      res.json({ id: user.id, username: user.username, email: user.email, message: 'Autentificare reușită!' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/auth/reset-password', async (req, res) => {
    try {
      const { identifier, newPassword } = req.body;
      if (!identifier || !newPassword) {
        return res.status(400).json({ error: 'Specifică utilizatorul sau emailul și noua parolă.' });
      }
      if (newPassword.length < 4) {
        return res.status(400).json({ error: 'Noua parolă trebuie să aibă cel puțin 4 caractere.' });
      }

      const cleanId = String(identifier).trim();
      const auth = await db.getAuthDb();

      const user = await auth.get(
        `SELECT id, username, email FROM users WHERE LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?)`,
        [cleanId, cleanId]
      );

      if (!user) {
        return res.status(404).json({ error: 'Nu a fost găsit niciun cont cu acest utilizator sau email.' });
      }

      const hash = hashPassword(newPassword);
      await auth.run(`UPDATE users SET password_hash = ? WHERE id = ?`, [hash, user.id]);

      res.json({ message: 'Parola a fost actualizată cu succes! Te poți conecta acum.' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    db.closeUserDb();
    res.json({ message: 'Deconectat cu succes.' });
  });

  app.get('/api/auth/me', async (req, res) => {
    const currentId = db.getCurrentUserId();
    if (!currentId) {
      return res.json({ user: null });
    }
    const auth = await db.getAuthDb();
    const user = await auth.get(`SELECT id, username, email, created_at FROM users WHERE id = ?`, [currentId]);
    res.json({ user: user || null });
  });

  // ==========================================
  // RUTE PROIECTE (EXCLUSIV PENTRU CHELTUIELI)
  // ==========================================
  app.get('/api/proiecte', async (req, res) => {
    try {
      const rows = await db.all(`
        SELECT id, nume, updated_at
        FROM proiecte
        ORDER BY updated_at DESC, id DESC
      `);
      res.json(rows);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/proiecte', async (req, res) => {
    try {
      const { nume } = req.body;
      if (!nume || !String(nume).trim()) {
        return res.status(400).json({ error: 'Numele proiectului este obligatoriu' });
      }

      const cleanNume = String(nume).trim();
      const acum = Date.now();
      const info = await db.run(
        `INSERT INTO proiecte (nume, updated_at) VALUES (?, ?)`,
        [cleanNume, acum]
      );

      await db.run(`DELETE FROM history_actions WHERE is_undone = 1`);
      await db.run(
        `INSERT INTO history_actions (action_type, categorie, record_id, data_after, timestamp) VALUES (?, ?, ?, ?, ?)`,
        ['CREATE_PROJECT', 'proiect', info.lastInsertRowid, JSON.stringify({ id: info.lastInsertRowid, nume: cleanNume, updated_at: acum }), acum]
      );

      syncToDrive(db.getCurrentUserId()).catch(err => console.error('[Drive Sync Background]:', err));
      res.json({ id: info.lastInsertRowid, nume: cleanNume, message: 'Proiect creat' });
    } catch (err) {
      if (err.message && err.message.includes('UNIQUE')) {
        return res.status(400).json({ error: 'Un proiect cu acest nume există deja' });
      }
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/proiecte/:id', async (req, res) => {
    try {
      const id = Number(req.params.id);
      const { nume } = req.body;
      if (!nume || !String(nume).trim()) {
        return res.status(400).json({ error: 'Numele nu poate fi gol' });
      }

      const current = await db.get(`SELECT * FROM proiecte WHERE id = ?`, [id]);
      if (!current) return res.status(404).json({ error: 'Proiectul nu există' });

      const newNume = String(nume).trim();
      const acum = Date.now();

      await db.run(`UPDATE proiecte SET nume = ?, updated_at = ? WHERE id = ?`, [newNume, acum, id]);

      await db.run(`DELETE FROM history_actions WHERE is_undone = 1`);
      await db.run(
        `INSERT INTO history_actions (action_type, categorie, record_id, data_before, data_after, timestamp) VALUES (?, ?, ?, ?, ?, ?)`,
        [
          'UPDATE_PROJECT',
          'proiect',
          id,
          JSON.stringify({ id, nume: current.nume, updated_at: current.updated_at }),
          JSON.stringify({ id, nume: newNume, updated_at: acum }),
          acum
        ]
      );

      syncToDrive(db.getCurrentUserId()).catch(err => console.error('[Drive Sync Background]:', err));
      res.json({ message: 'Proiect redenumit cu succes' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/proiecte/:id/inregistrari', async (req, res) => {
    try {
      const id = Number(req.params.id);
      const rows = await db.all(`
        SELECT id, an, luna, suma, tip_cheltuiala AS tip, descriere, proiect_id, 'cheltuiala' AS categorie, COALESCE(timestamp, id * 1000) AS sort_ts
        FROM cheltuieli WHERE proiect_id = ?
        ORDER BY sort_ts DESC
      `, [id]);
      res.json(rows);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/proiecte/:id', async (req, res) => {
    try {
      const id = Number(req.params.id);
      const currentProiect = await db.get(`SELECT * FROM proiecte WHERE id = ?`, [id]);
      if (!currentProiect) return res.status(404).json({ error: 'Proiectul nu există' });

      const cheltuieliProiect = await db.all(`SELECT * FROM cheltuieli WHERE proiect_id = ?`, [id]);

      await db.run(`DELETE FROM cheltuieli WHERE proiect_id = ?`, [id]);
      await db.run(`DELETE FROM proiecte WHERE id = ?`, [id]);

      const acum = Date.now();
      await db.run(`DELETE FROM history_actions WHERE is_undone = 1`);
      await db.run(
        `INSERT INTO history_actions (action_type, categorie, record_id, data_before, timestamp) VALUES (?, ?, ?, ?, ?)`,
        [
          'DELETE_PROJECT',
          'proiect',
          id,
          JSON.stringify({
            proiect: currentProiect,
            cheltuieli: cheltuieliProiect
          }),
          acum
        ]
      );

      syncToDrive(db.getCurrentUserId()).catch(err => console.error('[Drive Sync Background]:', err));
      res.json({ message: 'Proiectul și cheltuielile sale au fost șterse' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // ANALIZĂ GRAFIC & CALCUL TOTAL
  // ==========================================
  app.post('/api/calcul-total', async (req, res) => {
    try {
      const { categorie, an, luna, tip } = req.body;
      const tabela = categorie === 'venituri' ? 'venituri' : 'cheltuieli';
      const colTip = categorie === 'venituri' ? 'tip_venit' : 'tip_cheltuiala';

      let sql = `SELECT COALESCE(SUM(suma), 0) AS total FROM ${tabela} WHERE 1=1`;
      const params = [];

      if (an && String(an).toUpperCase() !== 'TOT') {
        sql += ` AND an = ?`;
        params.push(Number(an));
      }
      if (luna && String(luna).toUpperCase() !== 'TOT') {
        sql += ` AND luna = ?`;
        params.push(Number(luna));
      }
      if (tip && String(tip).toUpperCase() !== 'TOT') {
        sql += ` AND LOWER(${colTip}) = LOWER(?)`;
        params.push(String(tip).trim());
      }

      const row = await db.get(sql, params);
      res.json({ total: row ? row.total : 0 });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/analiza-grafic', async (req, res) => {
    try {
      const { categorie, an, modAnaliza, valoareFixa } = req.body;
      const tabela = categorie === 'venituri' ? 'venituri' : 'cheltuieli';
      const colTip = categorie === 'venituri' ? 'tip_venit' : 'tip_cheltuiala';
      const anNum = Number(an);

      const NOMENCLATOR_VENITURI = [
        'firma', 'economii', 'diverse', 'vanzari', 'investitii', 'chirie', 'pensie', 'protocol'
      ];
      const NOMENCLATOR_CHELTUIELI = [
        'alimente', 'bauturi', 'medicale', 'haine', 'achizitii', 'distractii', 'educatie',
        'protocol', 'hobby', 'servicii', 'locuinta', 'investitii', 'amenajari', 'juridica',
        'turism', 'firma', 'impozite', 'amenzi'
      ];

      if (modAnaliza === 'tip_fix') {
        let rows;
        if (String(valoareFixa).toUpperCase() === 'TOATE') {
          rows = await db.all(`
            SELECT luna, COALESCE(SUM(suma), 0) AS total
            FROM ${tabela}
            WHERE an = ?
            GROUP BY luna
          `, [anNum]);
        } else {
          rows = await db.all(`
            SELECT luna, COALESCE(SUM(suma), 0) AS total
            FROM ${tabela}
            WHERE an = ? AND LOWER(${colTip}) = LOWER(?)
            GROUP BY luna
          `, [anNum, String(valoareFixa).trim()]);
        }

        const luniScurte = ['IAN', 'FEB', 'MAR', 'APR', 'MAI', 'IUN', 'IUL', 'AUG', 'SEP', 'OCT', 'NOI', 'DEC'];
        const dateLuni = Array.from({ length: 12 }, (_, i) => {
          const lNum = i + 1;
          const gasit = rows.find(r => Number(r.luna) === lNum);
          return {
            cheie: lNum,
            eticheta: luniScurte[i],
            suma: gasit ? gasit.total : 0
          };
        });

        return res.json({ date: dateLuni, tipAxa: 'Lună' });
      } else {
        const listaCategorii = categorie === 'venituri' ? NOMENCLATOR_VENITURI : NOMENCLATOR_CHELTUIELI;

        const rows = await db.all(`
          SELECT ${colTip} AS tip, COALESCE(SUM(suma), 0) AS total
          FROM ${tabela}
          WHERE an = ? AND luna = ?
          GROUP BY ${colTip}
        `, [anNum, Number(valoareFixa)]);

        const dateCategorii = listaCategorii.map((cat) => {
          const gasit = rows.find(r => String(r.tip).trim().toLowerCase() === cat.toLowerCase());
          return {
            cheie: cat,
            eticheta: cat.toUpperCase(),
            suma: gasit ? gasit.total : 0
          };
        });

        return res.json({ date: dateCategorii, tipAxa: 'Categorii' });
      }
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // VENITURI
  // ==========================================
  app.post('/api/venituri', async (req, res) => {
    try {
      const { an, luna, suma, tip_venit, descriere } = req.body;
      const ts = Date.now();

      const info = await db.run(
        `INSERT INTO venituri (an, luna, suma, tip_venit, descriere, timestamp) VALUES (?, ?, ?, ?, ?, ?)`,
        [Number(an), Number(luna), Number(suma), String(tip_venit).trim(), descriere ? String(descriere).trim() : '', ts]
      );

      await db.run(`DELETE FROM history_actions WHERE is_undone = 1`);
      await db.run(
        `INSERT INTO history_actions (action_type, categorie, record_id, data_after, timestamp) VALUES (?, ?, ?, ?, ?)`,
        ['CREATE', 'venit', info.lastInsertRowid, JSON.stringify({ id: info.lastInsertRowid, an, luna, suma, tip: tip_venit, descriere: descriere || '', timestamp: ts }), ts]
      );

      syncToDrive(db.getCurrentUserId()).catch(err => console.error('[Drive Sync Background]:', err));
      res.json({ id: info.lastInsertRowid, message: 'Venit adăugat cu succes' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/venituri/:id', async (req, res) => {
    try {
      const id = Number(req.params.id);
      const { an, luna, suma, tip_venit, descriere } = req.body;

      const current = await db.get(`SELECT * FROM venituri WHERE id = ?`, [id]);
      if (!current) return res.status(404).json({ error: 'Înregistrarea nu există' });

      await db.run(
        `UPDATE venituri SET an = ?, luna = ?, suma = ?, tip_venit = ?, descriere = ? WHERE id = ?`,
        [Number(an), Number(luna), Number(suma), String(tip_venit).trim(), descriere ? String(descriere).trim() : '', id]
      );

      await db.run(`DELETE FROM history_actions WHERE is_undone = 1`);
      await db.run(
        `INSERT INTO history_actions (action_type, categorie, record_id, data_before, data_after, timestamp) VALUES (?, ?, ?, ?, ?, ?)`,
        [
          'UPDATE', 'venit', id,
          JSON.stringify({ id, an: current.an, luna: current.luna, suma: current.suma, tip: current.tip_venit, descriere: current.descriere || '', timestamp: current.timestamp }),
          JSON.stringify({ id, an, luna, suma, tip: tip_venit, descriere: descriere || '', timestamp: current.timestamp }),
          Date.now()
        ]
      );

      syncToDrive(db.getCurrentUserId()).catch(err => console.error('[Drive Sync Background]:', err));
      res.json({ message: 'Venit actualizat cu succes' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/venituri/:id', async (req, res) => {
    try {
      const id = Number(req.params.id);
      const current = await db.get(`SELECT * FROM venituri WHERE id = ?`, [id]);
      if (current) {
        await db.run(`DELETE FROM venituri WHERE id = ?`, [id]);
        await db.run(`DELETE FROM history_actions WHERE is_undone = 1`);
        await db.run(
          `INSERT INTO history_actions (action_type, categorie, record_id, data_before, timestamp) VALUES (?, ?, ?, ?, ?)`,
          [
            'DELETE', 'venit', id,
            JSON.stringify({ id, an: current.an, luna: current.luna, suma: current.suma, tip: current.tip_venit, descriere: current.descriere || '', timestamp: current.timestamp || (id * 1000) }),
            Date.now()
          ]
        );
        syncToDrive(db.getCurrentUserId()).catch(err => console.error('[Drive Sync Background]:', err));
      }
      res.json({ message: 'Venit șters' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // CHELTUIELI
  // ==========================================
  app.post('/api/cheltuieli', async (req, res) => {
    try {
      const { an, luna, suma, tip_cheltuiala, descriere, proiect_id } = req.body;
      const ts = Date.now();
      const pId = proiect_id ? Number(proiect_id) : null;

      const info = await db.run(
        `INSERT INTO cheltuieli (an, luna, suma, tip_cheltuiala, descriere, proiect_id, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [Number(an), Number(luna), Number(suma), String(tip_cheltuiala).trim(), descriere ? String(descriere).trim() : '', pId, ts]
      );

      await updateProiectTimestamp(pId);

      await db.run(`DELETE FROM history_actions WHERE is_undone = 1`);
      await db.run(
        `INSERT INTO history_actions (action_type, categorie, record_id, data_after, timestamp) VALUES (?, ?, ?, ?, ?)`,
        ['CREATE', 'cheltuiala', info.lastInsertRowid, JSON.stringify({ id: info.lastInsertRowid, an, luna, suma, tip: tip_cheltuiala, descriere: descriere || '', proiect_id: pId, timestamp: ts }), ts]
      );

      syncToDrive(db.getCurrentUserId()).catch(err => console.error('[Drive Sync Background]:', err));
      res.json({ id: info.lastInsertRowid, message: 'Cheltuială adăugată cu succes' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/cheltuieli/:id', async (req, res) => {
    try {
      const id = Number(req.params.id);
      const { an, luna, suma, tip_cheltuiala, descriere, proiect_id } = req.body;
      const pId = proiect_id ? Number(proiect_id) : null;

      const current = await db.get(`SELECT * FROM cheltuieli WHERE id = ?`, [id]);
      if (!current) return res.status(404).json({ error: 'Înregistrarea nu există' });

      await db.run(
        `UPDATE cheltuieli SET an = ?, luna = ?, suma = ?, tip_cheltuiala = ?, descriere = ?, proiect_id = ? WHERE id = ?`,
        [Number(an), Number(luna), Number(suma), String(tip_cheltuiala).trim(), descriere ? String(descriere).trim() : '', pId, id]
      );

      await updateProiectTimestamp(pId);
      if (current.proiect_id && current.proiect_id !== pId) {
        await updateProiectTimestamp(current.proiect_id);
      }

      await db.run(`DELETE FROM history_actions WHERE is_undone = 1`);
      await db.run(
        `INSERT INTO history_actions (action_type, categorie, record_id, data_before, data_after, timestamp) VALUES (?, ?, ?, ?, ?, ?)`,
        [
          'UPDATE', 'cheltuiala', id,
          JSON.stringify({ id, an: current.an, luna: current.luna, suma: current.suma, tip: current.tip_cheltuiala, descriere: current.descriere || '', proiect_id: current.proiect_id, timestamp: current.timestamp }),
          JSON.stringify({ id, an, luna, suma, tip: tip_cheltuiala, descriere: descriere || '', proiect_id: pId, timestamp: current.timestamp }),
          Date.now()
        ]
      );

      syncToDrive(db.getCurrentUserId()).catch(err => console.error('[Drive Sync Background]:', err));
      res.json({ message: 'Cheltuială actualizată cu succes' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/cheltuieli/:id', async (req, res) => {
    try {
      const id = Number(req.params.id);
      const current = await db.get(`SELECT * FROM cheltuieli WHERE id = ?`, [id]);
      if (current) {
        await db.run(`DELETE FROM cheltuieli WHERE id = ?`, [id]);
        await updateProiectTimestamp(current.proiect_id);
        await db.run(`DELETE FROM history_actions WHERE is_undone = 1`);
        await db.run(
          `INSERT INTO history_actions (action_type, categorie, record_id, data_before, timestamp) VALUES (?, ?, ?, ?, ?)`,
          [
            'DELETE', 'cheltuiala', id,
            JSON.stringify({ id, an: current.an, luna: current.luna, suma: current.suma, tip: current.tip_cheltuiala, descriere: current.descriere || '', proiect_id: current.proiect_id, timestamp: current.timestamp || (id * 1000) }),
            Date.now()
          ]
        );
        syncToDrive(db.getCurrentUserId()).catch(err => console.error('[Drive Sync Background]:', err));
      }
      res.json({ message: 'Cheltuială ștearsă' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // MEMORIE (ULTIMELE 40 ÎNREGISTRĂRI)
  // ==========================================
  app.get('/api/inregistrari-recente', async (req, res) => {
    try {
      const sql = `
        SELECT v.id, v.an, v.luna, v.suma, v.tip_venit AS tip, v.descriere, NULL AS proiect_id, NULL AS proiect_nume, 'venit' AS categorie, COALESCE(v.timestamp, v.id * 1000) AS sort_ts
        FROM venituri v
        UNION ALL
        SELECT c.id, c.an, c.luna, c.suma, c.tip_cheltuiala AS tip, c.descriere, c.proiect_id, p.nume AS proiect_nume, 'cheltuiala' AS categorie, COALESCE(c.timestamp, c.id * 1000) AS sort_ts
        FROM cheltuieli c
        LEFT JOIN proiecte p ON c.proiect_id = p.id
        ORDER BY sort_ts DESC
        LIMIT 40
      `;
      const rows = await db.all(sql);
      res.json(rows);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // UNDO & REDO
  // ==========================================
  app.get('/api/history/status', async (req, res) => {
    try {
      const lastAction = await db.get(`SELECT id FROM history_actions WHERE is_undone = 0 LIMIT 1`);
      const countV = await db.get(`SELECT COUNT(*) as c FROM venituri`);
      const countC = await db.get(`SELECT COUNT(*) as c FROM cheltuieli`);
      const countP = await db.get(`SELECT COUNT(*) as c FROM proiecte`);
      const totalElements = (countV?.c || 0) + (countC?.c || 0) + (countP?.c || 0);

      const canUndo = !!lastAction || totalElements > 0;
      const lastRedo = await db.get(`SELECT id FROM history_actions WHERE is_undone = 1 LIMIT 1`);
      const canRedo = !!lastRedo;

      res.json({ canUndo, canRedo });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/history/undo', async (req, res) => {
    try {
      let act = await db.get(`SELECT * FROM history_actions WHERE is_undone = 0 ORDER BY id DESC LIMIT 1`);

      if (act) {
        if (act.action_type === 'CREATE_PROJECT') {
          await db.run(`DELETE FROM proiecte WHERE id = ?`, [act.record_id]);
        } else if (act.action_type === 'UPDATE_PROJECT') {
          const b = JSON.parse(act.data_before);
          await db.run(`UPDATE proiecte SET nume = ?, updated_at = ? WHERE id = ?`, [b.nume, b.updated_at, act.record_id]);
        } else if (act.action_type === 'DELETE_PROJECT') {
          const b = JSON.parse(act.data_before);
          const p = b.proiect;
          await db.run(`INSERT OR REPLACE INTO proiecte (id, nume, updated_at, created_at) VALUES (?, ?, ?, ?)`, [p.id, p.nume, p.updated_at, p.created_at || new Date().toISOString()]);

          if (Array.isArray(b.cheltuieli)) {
            for (const c of b.cheltuieli) {
              await db.run(
                `INSERT OR REPLACE INTO cheltuieli (id, an, luna, suma, tip_cheltuiala, descriere, proiect_id, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [c.id, c.an, c.luna, c.suma, c.tip_cheltuiala, c.descriere || '', c.proiect_id, c.timestamp]
              );
            }
          }
        } else {
          const tabela = act.categorie === 'venit' ? 'venituri' : 'cheltuieli';

          if (act.action_type === 'CREATE') {
            const rec = await db.get(`SELECT proiect_id FROM ${tabela} WHERE id = ?`, [act.record_id]);
            await db.run(`DELETE FROM ${tabela} WHERE id = ?`, [act.record_id]);
            if (rec) await updateProiectTimestamp(rec.proiect_id);
          } else if (act.action_type === 'DELETE') {
            const b = JSON.parse(act.data_before);
            if (act.categorie === 'venit') {
              await db.run(
                `INSERT OR REPLACE INTO venituri (id, an, luna, suma, tip_venit, descriere, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [b.id, Number(b.an), Number(b.luna), Number(b.suma), String(b.tip).trim(), b.descriere || '', b.timestamp]
              );
            } else {
              await db.run(
                `INSERT OR REPLACE INTO cheltuieli (id, an, luna, suma, tip_cheltuiala, descriere, proiect_id, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [b.id, Number(b.an), Number(b.luna), Number(b.suma), String(b.tip).trim(), b.descriere || '', b.proiect_id || null, b.timestamp]
              );
              await updateProiectTimestamp(b.proiect_id);
            }
          } else if (act.action_type === 'UPDATE') {
            const b = JSON.parse(act.data_before);
            if (act.categorie === 'venit') {
              await db.run(
                `UPDATE venituri SET an = ?, luna = ?, suma = ?, tip_venit = ?, descriere = ? WHERE id = ?`,
                [Number(b.an), Number(luna), Number(b.suma), String(b.tip).trim(), b.descriere || '', act.record_id]
              );
            } else {
              await db.run(
                `UPDATE cheltuieli SET an = ?, luna = ?, suma = ?, tip_cheltuiala = ?, descriere = ?, proiect_id = ? WHERE id = ?`,
                [Number(b.an), Number(b.luna), Number(b.suma), String(b.tip).trim(), b.descriere || '', b.proiect_id || null, act.record_id]
              );
              await updateProiectTimestamp(b.proiect_id);
            }
          }
        }

        await db.run(`UPDATE history_actions SET is_undone = 1, undone_at = ? WHERE id = ?`, [Date.now(), act.id]);
      } else {
        const ultimaInregistrare = await db.get(`
          SELECT id, an, luna, suma, tip_venit AS tip, descriere, NULL AS proiect_id, timestamp, 'venit' AS categorie, COALESCE(timestamp, id * 1000) AS sort_ts
          FROM venituri
          UNION ALL
          SELECT id, an, luna, suma, tip_cheltuiala AS tip, descriere, proiect_id, timestamp, 'cheltuiala' AS categorie, COALESCE(timestamp, id * 1000) AS sort_ts
          FROM cheltuieli
          ORDER BY sort_ts DESC
          LIMIT 1
        `);

        if (!ultimaInregistrare) {
          const ultimulProiect = await db.get(`SELECT * FROM proiecte ORDER BY id DESC LIMIT 1`);
          if (!ultimulProiect) {
            return res.status(400).json({ error: 'Nu mai există nimic de anulat' });
          }

          await db.run(`DELETE FROM proiecte WHERE id = ?`, [ultimulProiect.id]);
          const now = Date.now();
          await db.run(
            `INSERT INTO history_actions (action_type, categorie, record_id, data_after, is_undone, undone_at, timestamp) VALUES (?, ?, ?, ?, 1, ?, ?)`,
            ['CREATE_PROJECT', 'proiect', ultimulProiect.id, JSON.stringify(ultimulProiect), now, now]
          );
        } else {
          const tabela = ultimaInregistrare.categorie === 'venit' ? 'venituri' : 'cheltuieli';
          await db.run(`DELETE FROM ${tabela} WHERE id = ?`, [ultimaInregistrare.id]);
          if (ultimaInregistrare.proiect_id) await updateProiectTimestamp(ultimaInregistrare.proiect_id);

          const now = Date.now();
          await db.run(
            `INSERT INTO history_actions (action_type, categorie, record_id, data_after, is_undone, undone_at, timestamp) VALUES (?, ?, ?, ?, 1, ?, ?)`,
            [
              'CREATE',
              ultimaInregistrare.categorie,
              ultimaInregistrare.id,
              JSON.stringify({
                id: ultimaInregistrare.id,
                an: ultimaInregistrare.an,
                luna: ultimaInregistrare.luna,
                suma: ultimaInregistrare.suma,
                tip: ultimaInregistrare.tip,
                descriere: ultimaInregistrare.descriere || '',
                proiect_id: ultimaInregistrare.proiect_id || null,
                timestamp: ultimaInregistrare.timestamp || (ultimaInregistrare.id * 1000)
              }),
              now,
              now
            ]
          );
        }
      }

      syncToDrive(db.getCurrentUserId()).catch(err => console.error('[Drive Sync Background]:', err));
      res.json({ success: true });
    } catch (err) {
      console.error('Eroare Undo:', err);
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/history/redo', async (req, res) => {
    try {
      const act = await db.get(`SELECT * FROM history_actions WHERE is_undone = 1 ORDER BY undone_at DESC, id DESC LIMIT 1`);
      if (!act) return res.status(400).json({ error: 'Nimic de refăcut' });

      if (act.action_type === 'CREATE_PROJECT') {
        const a = JSON.parse(act.data_after);
        await db.run(`INSERT OR REPLACE INTO proiecte (id, nume, updated_at) VALUES (?, ?, ?)`, [a.id, a.nume, a.updated_at || Date.now()]);
      } else if (act.action_type === 'UPDATE_PROJECT') {
        const a = JSON.parse(act.data_after);
        await db.run(`UPDATE proiecte SET nume = ?, updated_at = ? WHERE id = ?`, [a.nume, a.updated_at, act.record_id]);
      } else if (act.action_type === 'DELETE_PROJECT') {
        await db.run(`DELETE FROM cheltuieli WHERE proiect_id = ?`, [act.record_id]);
        await db.run(`DELETE FROM proiecte WHERE id = ?`, [act.record_id]);
      } else {
        const tabela = act.categorie === 'venit' ? 'venituri' : 'cheltuieli';

        if (act.action_type === 'CREATE') {
          const a = JSON.parse(act.data_after);
          if (act.categorie === 'venit') {
            await db.run(
              `INSERT OR REPLACE INTO venituri (id, an, luna, suma, tip_venit, descriere, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?)`,
              [a.id, Number(a.an), Number(a.luna), Number(a.suma), String(a.tip).trim(), a.descriere || '', a.timestamp]
            );
          } else {
            await db.run(
              `INSERT OR REPLACE INTO cheltuieli (id, an, luna, suma, tip_cheltuiala, descriere, proiect_id, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
              [a.id, Number(a.an), Number(a.luna), Number(a.suma), String(a.tip).trim(), a.descriere || '', a.proiect_id || null, a.timestamp]
            );
            await updateProiectTimestamp(a.proiect_id);
          }
        } else if (act.action_type === 'DELETE') {
          const rec = await db.get(`SELECT proiect_id FROM ${tabela} WHERE id = ?`, [act.record_id]);
          await db.run(`DELETE FROM ${tabela} WHERE id = ?`, [act.record_id]);
          if (rec) await updateProiectTimestamp(rec.proiect_id);
        } else if (act.action_type === 'UPDATE') {
          const a = JSON.parse(act.data_after);
          if (act.categorie === 'venit') {
            await db.run(
              `UPDATE venituri SET an = ?, luna = ?, suma = ?, tip_venit = ?, descriere = ? WHERE id = ?`,
              [Number(a.an), Number(a.luna), Number(a.suma), String(a.tip).trim(), a.descriere || '', act.record_id]
            );
          } else {
            await db.run(
              `UPDATE cheltuieli SET an = ?, luna = ?, suma = ?, tip_cheltuiala = ?, descriere = ?, proiect_id = ? WHERE id = ?`,
              [Number(a.an), Number(a.luna), Number(a.suma), String(a.tip).trim(), a.descriere || '', a.proiect_id || null, act.record_id]
            );
            await updateProiectTimestamp(a.proiect_id);
          }
        }
      }

      await db.run(`UPDATE history_actions SET is_undone = 0, undone_at = 0 WHERE id = ?`, [act.id]);
      syncToDrive(db.getCurrentUserId()).catch(err => console.error('[Drive Sync Background]:', err));
      res.json({ success: true });
    } catch (err) {
      console.error('Eroare Redo:', err);
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // ANI DISPONIBILI & COMPARAȚIE MULTIANUALĂ
  // ==========================================
  app.get('/api/ani-disponibili', async (req, res) => {
    try {
      const rowsCheltuieli = await db.all(`SELECT DISTINCT an FROM cheltuieli WHERE an IS NOT NULL`);
      const rowsVenituri = await db.all(`SELECT DISTINCT an FROM venituri WHERE an IS NOT NULL`);
      const setAni = new Set([
        ...rowsCheltuieli.map(r => Number(r.an)),
        ...rowsVenituri.map(r => Number(r.an)),
        new Date().getFullYear()
      ]);
      const ani = Array.from(setAni).sort((a, b) => b - a);
      res.json(ani);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/analiza-multianuala', async (req, res) => {
    try {
      const { categorie, ani, modAnaliza, valoareFixa } = req.body;
      const tabela = categorie === 'venituri' ? 'venituri' : 'cheltuieli';
      const colTip = categorie === 'venituri' ? 'tip_venit' : 'tip_cheltuiala';
      const aniNum = (ani || []).map(Number);

      const NOMENCLATOR_VENITURI = [
        'firma', 'economii', 'diverse', 'vanzari', 'investitii', 'chirie', 'pensie', 'protocol'
      ];
      const NOMENCLATOR_CHELTUIELI = [
        'alimente', 'bauturi', 'medicale', 'haine', 'achizitii', 'distractii', 'educatie',
        'protocol', 'hobby', 'servicii', 'locuinta', 'investitii', 'amenajari', 'juridica',
        'turism', 'firma', 'impozite', 'amenzi'
      ];

      const luniScurte = ['IAN', 'FEB', 'MAR', 'APR', 'MAI', 'IUN', 'IUL', 'AUG', 'SEP', 'OCT', 'NOI', 'DEC'];

      if (modAnaliza === 'tip_fix') {
        const dateLuni = Array.from({ length: 12 }, (_, i) => {
          const lNum = i + 1;
          return {
            cheie: lNum,
            eticheta: luniScurte[i],
            valori: {}
          };
        });

        for (const an of aniNum) {
          let rows;
          if (String(valoareFixa).toUpperCase() === 'TOATE') {
            rows = await db.all(`
              SELECT luna, COALESCE(SUM(suma), 0) AS total
              FROM ${tabela}
              WHERE an = ?
              GROUP BY luna
            `, [an]);
          } else {
            rows = await db.all(`
              SELECT luna, COALESCE(SUM(suma), 0) AS total
              FROM ${tabela}
              WHERE an = ? AND LOWER(${colTip}) = LOWER(?)
              GROUP BY luna
            `, [an, String(valoareFixa).trim()]);
          }

          dateLuni.forEach(dl => {
            const gasit = rows.find(r => Number(r.luna) === dl.cheie);
            dl.valori[an] = gasit ? gasit.total : 0;
          });
        }

        return res.json({ date: dateLuni, tipAxa: 'Lună' });
      } else {
        const listaCategorii = categorie === 'venituri' ? NOMENCLATOR_VENITURI : NOMENCLATOR_CHELTUIELI;

        const dateCategorii = listaCategorii.map(cat => ({
          cheie: cat,
          eticheta: cat.toUpperCase(),
          valori: {}
        }));

        for (const an of aniNum) {
          const rows = await db.all(`
            SELECT ${colTip} AS tip, COALESCE(SUM(suma), 0) AS total
            FROM ${tabela}
            WHERE an = ? AND luna = ?
            GROUP BY ${colTip}
          `, [an, Number(valoareFixa)]);

          dateCategorii.forEach(dc => {
            const gasit = rows.find(r => String(r.tip).trim().toLowerCase() === dc.cheie.toLowerCase());
            dc.valori[an] = gasit ? gasit.total : 0;
          });
        }

        return res.json({ date: dateCategorii, tipAxa: 'Categorii' });
      }
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });

  const frontendDistPath = path.join(__dirname, '../frontend/dist');
  app.use(express.static(frontendDistPath));
  app.use((req, res) => {
    res.sendFile(path.join(frontendDistPath, 'index.html'));
  });

  app.listen(PORT, () => {
    console.log(`🚀 Serverul BADGER rulează pe http://localhost:${PORT}`);
  });
}

startServer();