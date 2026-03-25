const express = require('express');
const { MongoClient } = require('mongodb');
const path = require('path');

const app = express();
app.use(express.json({ limit: '5mb' }));

// ── MongoDB ──
const MONGO_URI = process.env.MONGO_URI;
let db;

async function connectDB() {
  const client = new MongoClient(MONGO_URI);
  await client.connect();
  db = client.db('minipreco');
  console.log('✅ MongoDB conectado!');

  // Inicializa dados padrão se o banco estiver vazio
  const col = db.collection('appdata');
  const exists = await col.findOne({ _id: 'main' });
  if (!exists) {
    await col.insertOne({ _id: 'main', ...defaultDB() });
    console.log('📦 Dados padrão inseridos.');
  }
}

async function readDB() {
  return db.collection('appdata').findOne({ _id: 'main' });
}

async function writeDB(data) {
  const { _id, ...rest } = data;
  await db.collection('appdata').updateOne(
    { _id: 'main' },
    { $set: rest },
    { upsert: true }
  );
}

function defaultDB() {
  return {
    passwords: { func: 'feira123', boss: 'patrao123' },
    catalog: [
      { cat:'🥦 VERDURAS', ico:'🥦', items:[
        {name:'ALFACE',code:''},{name:'RÚCULA',code:''},{name:'ESPINAFRE',code:''},
        {name:'COUVE',code:''},{name:'ACELGA',code:''},{name:'REPOLHO',code:''},
        {name:'BRÓCOLIS',code:''},{name:'COUVE-FLOR',code:''},{name:'SALSA',code:''},
        {name:'CEBOLINHA',code:''},{name:'COENTRO',code:''}
      ]},
      { cat:'🍎 FRUTAS', ico:'🍎', items:[
        {name:'BANANA',code:''},{name:'MAÇÃ',code:''},{name:'PÊRA',code:''},
        {name:'LARANJA',code:''},{name:'TANGERINA',code:''},{name:'LIMÃO',code:''},
        {name:'MAMÃO',code:''},{name:'MELÃO',code:''},{name:'MELANCIA',code:''},
        {name:'ABACAXI',code:''},{name:'MANGA',code:''},{name:'MORANGO',code:''}
      ]},
      { cat:'🥕 LEGUMES', ico:'🥕', items:[
        {name:'CENOURA',code:''},{name:'BATATA',code:''},{name:'BATATA-DOCE',code:''},
        {name:'AIPIM',code:''},{name:'CHUCHU',code:''},{name:'ABOBRINHA',code:''},
        {name:'BERINJELA',code:''},{name:'PIMENTÃO VERDE',code:''},
        {name:'PIMENTÃO VERMELHO',code:''},{name:'TOMATE',code:''},
        {name:'PEPINO',code:''},{name:'BETERRABA',code:''}
      ]},
      { cat:'🌿 TEMPEROS', ico:'🌿', items:[
        {name:'ALHO',code:''},{name:'CEBOLA',code:''},{name:'GENGIBRE',code:''},
        {name:'PIMENTA',code:''},{name:'LOURO',code:''},{name:'ALECRIM',code:''}
      ]},
      { cat:'🥚 OVOS & LATICÍNIOS', ico:'🥚', items:[
        {name:'OVOS CAIPIRA',code:''},{name:'OVOS BRANCOS',code:''},
        {name:'QUEIJO MINAS',code:''},{name:'QUEIJO COALHO',code:''}
      ]},
      { cat:'🌽 GRÃOS & SECOS', ico:'🌽', items:[
        {name:'FEIJÃO CARIOCA',code:''},{name:'FEIJÃO PRETO',code:''},
        {name:'LENTILHA',code:''},{name:'AMENDOIM',code:''}
      ]}
    ],
    lists: [],
    purchase: {}
  };
}

// ── API ──
app.post('/api/login', async (req, res) => {
  const { role, pass } = req.body;
  const data = await readDB();
  const ok = role === 'func' ? pass === data.passwords.func : pass === data.passwords.boss;
  res.json({ ok });
});

app.get('/api/catalog', async (req, res) => {
  const data = await readDB();
  res.json(data.catalog);
});

app.post('/api/catalog', async (req, res) => {
  const data = await readDB();
  data.catalog = req.body;
  await writeDB(data);
  res.json({ ok: true });
});

app.get('/api/lists', async (req, res) => {
  const data = await readDB();
  res.json(data.lists);
});

app.post('/api/lists', async (req, res) => {
  const data = await readDB();
  const lista = req.body;
  lista.id = Date.now();
  data.lists.push(lista);
  await writeDB(data);
  res.json({ ok: true, id: lista.id });
});

app.get('/api/purchase', async (req, res) => {
  const data = await readDB();
  res.json(data.purchase);
});

app.post('/api/purchase', async (req, res) => {
  const { lid, idx, data: pdata } = req.body;
  const data = await readDB();
  if (!data.purchase[lid]) data.purchase[lid] = {};
  data.purchase[lid][idx] = pdata;
  await writeDB(data);
  res.json({ ok: true });
});

app.post('/api/password', async (req, res) => {
  const { role, currentPass, newPass } = req.body;
  const data = await readDB();
  if (role === 'boss' && currentPass !== data.passwords.boss)
    return res.json({ ok: false, msg: 'Senha atual incorreta!' });
  data.passwords[role] = newPass;
  await writeDB(data);
  res.json({ ok: true });
});

app.delete('/api/lists', async (req, res) => {
  const data = await readDB();
  data.lists = [];
  data.purchase = {};
  await writeDB(data);
  res.json({ ok: true });
});

// ── Serve o frontend HTML embutido ──
app.get('/', (req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(HTML);
});

const PORT = process.env.PORT || 3000;

connectDB()
  .then(() => {
    app.listen(PORT, '0.0.0.0', () =>
      console.log('✅ MiniPreço rodando na porta', PORT)
    );
  })
  .catch(err => {
    console.error('❌ Erro ao conectar MongoDB:', err);
    process.exit(1);
  });

// ══════════════════════════════════════════════════════
// HTML DO APP EMBUTIDO NO SERVIDOR
// ══════════════════════════════════════════════════════
const HTML = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Lista de Compras – Comercial MiniPreço</title>
<link href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=Fredoka+One&display=swap" rel="stylesheet">
<style>
:root{--blue:#1a3fa8;--blue-dark:#0d2470;--blue-light:#3a60d4;--red:#e01c28;--green:#25d366;--green-dark:#128c7e;--orange:#f5a623;--orange-dark:#c47a00;--bg:#f0f3fb;--line:#dce3f5;--text:#1a2340;--shadow:0 2px 12px rgba(26,63,168,0.10);}
*{box-sizing:border-box;margin:0;padding:0;}
body{font-family:'Nunito',sans-serif;background:var(--bg);min-height:100vh;}
.hidden{display:none!important;}
#screen-login{min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:28px 16px;background:linear-gradient(155deg,var(--blue-dark) 0%,var(--blue) 55%,var(--blue-light) 100%);position:relative;overflow:hidden;}
#screen-login::before{content:'';position:absolute;width:320px;height:320px;background:rgba(255,255,255,0.04);border-radius:50%;top:-90px;left:-90px;}
#screen-login::after{content:'';position:absolute;width:260px;height:260px;background:rgba(224,28,40,0.09);border-radius:50%;bottom:-70px;right:-60px;}
.ll{display:flex;flex-direction:column;align-items:center;margin-bottom:26px;position:relative;z-index:1;}
.ll-badge{width:80px;height:80px;background:white;border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:'Fredoka One',cursive;font-size:40px;color:var(--blue);box-shadow:0 4px 22px rgba(0,0,0,0.22);margin-bottom:11px;}
.ll h1{font-family:'Fredoka One',cursive;color:white;font-size:1.65rem;text-align:center;}
.ll h1 span{color:#ff9ea3;}
.ll p{color:rgba(255,255,255,0.6);font-size:0.76rem;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;margin-top:4px;}
.role-cards{display:flex;gap:12px;margin-bottom:22px;position:relative;z-index:1;width:100%;max-width:400px;}
.rc{flex:1;background:rgba(255,255,255,0.1);border:2px solid rgba(255,255,255,0.18);border-radius:16px;padding:18px 10px;text-align:center;cursor:pointer;transition:all 0.2s;}
.rc:hover{background:rgba(255,255,255,0.17);transform:translateY(-2px);}
.rc.sel{background:white;border-color:white;box-shadow:0 6px 22px rgba(0,0,0,0.18);transform:translateY(-4px);}
.rc-ico{font-size:2rem;margin-bottom:5px;}
.rc-t{font-family:'Fredoka One',cursive;font-size:0.95rem;color:white;}
.rc.sel .rc-t{color:var(--blue);}
.rc-s{font-size:0.67rem;color:rgba(255,255,255,0.58);font-weight:700;margin-top:2px;}
.rc.sel .rc-s{color:#7785bb;}
.login-box{background:white;border-radius:20px;padding:22px 18px;box-shadow:0 8px 32px rgba(0,0,0,0.18);width:100%;max-width:400px;position:relative;z-index:1;}
.lb-title{font-family:'Fredoka One',cursive;color:var(--blue);font-size:1.15rem;margin-bottom:14px;text-align:center;}
.lb-err{background:#fff0f1;border:1.5px solid #ffb3b7;color:#cc1020;border-radius:8px;padding:8px 12px;font-size:0.82rem;font-weight:700;text-align:center;margin-bottom:10px;display:none;}
.fl{font-size:0.7rem;font-weight:800;color:var(--blue);text-transform:uppercase;letter-spacing:1px;margin-bottom:5px;}
.fi{width:100%;border:2px solid var(--line);border-radius:10px;padding:10px 13px;font-family:'Nunito',sans-serif;font-size:0.93rem;color:var(--text);outline:none;transition:border-color 0.2s;margin-bottom:12px;}
.fi:focus{border-color:var(--blue);}
.btn-blue{width:100%;background:linear-gradient(135deg,var(--blue) 0%,var(--blue-dark) 100%);color:white;border:none;border-radius:12px;padding:13px;font-family:'Fredoka One',cursive;font-size:1.05rem;cursor:pointer;box-shadow:0 4px 14px rgba(13,36,112,0.28);transition:transform 0.13s;}
.btn-blue:hover{transform:translateY(-2px);}
.loading-overlay{position:fixed;inset:0;background:rgba(13,36,112,0.7);display:flex;align-items:center;justify-content:center;z-index:9998;}
.loading-box{background:white;border-radius:16px;padding:28px 32px;text-align:center;}
.spinner{width:40px;height:40px;border:4px solid var(--line);border-top-color:var(--blue);border-radius:50%;animation:spin 0.8s linear infinite;margin:0 auto 12px;}
@keyframes spin{to{transform:rotate(360deg)}}
.loading-box p{font-weight:700;color:var(--blue);font-size:0.9rem;}
header{background:linear-gradient(135deg,var(--blue-dark) 0%,var(--blue) 60%,var(--blue-light) 100%);padding:13px 15px 15px;box-shadow:0 4px 18px rgba(13,36,112,0.28);}
.hi{max-width:680px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;}
.h-logo{display:flex;align-items:center;gap:9px;}
.h-badge{width:40px;height:40px;background:white;border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:'Fredoka One',cursive;font-size:19px;color:var(--blue);flex-shrink:0;}
.h-text h1{font-family:'Fredoka One',cursive;font-size:1.06rem;color:white;line-height:1;}
.h-text h1 span{color:#ff9ea3;}
.h-text p{font-size:0.61rem;color:rgba(255,255,255,0.62);font-weight:700;text-transform:uppercase;letter-spacing:1px;margin-top:1px;}
.user-pill{display:flex;align-items:center;gap:6px;background:rgba(255,255,255,0.13);border-radius:20px;padding:5px 11px 5px 7px;cursor:pointer;transition:background 0.15s;}
.user-pill:hover{background:rgba(255,255,255,0.22);}
.up-ico{font-size:1.1rem;} .up-name{font-size:0.75rem;font-weight:800;color:white;line-height:1;} .up-role{font-size:0.59rem;color:rgba(255,255,255,0.58);font-weight:700;} .up-out{font-size:0.72rem;color:rgba(255,255,255,0.4);margin-left:2px;}
.wrap{max-width:680px;margin:0 auto;padding:16px 12px 80px;}
.func-toolbar{display:flex;gap:8px;margin-bottom:13px;align-items:center;}
.func-toolbar-title{font-family:'Fredoka One',cursive;color:var(--blue);font-size:1rem;flex:1;}
.btn-toggle-edit{display:flex;align-items:center;gap:5px;padding:8px 14px;border-radius:10px;border:2px solid var(--line);background:white;font-family:'Nunito',sans-serif;font-weight:800;font-size:0.82rem;cursor:pointer;transition:all 0.15s;color:#8890b0;}
.btn-toggle-edit:hover{border-color:var(--orange);color:var(--orange-dark);}
.btn-toggle-edit.active{background:var(--orange);border-color:var(--orange-dark);color:white;}
.save-bar{display:none;background:white;border-radius:13px;padding:12px 14px;box-shadow:var(--shadow);margin-bottom:12px;align-items:center;gap:10px;border:2px solid var(--orange);}
.save-bar.show{display:flex;}
.save-bar-text{flex:1;font-size:0.82rem;font-weight:700;color:var(--orange-dark);}
.btn-save-inline{background:linear-gradient(135deg,#1a5c1a,#2e8b2e);color:white;border:none;border-radius:10px;padding:9px 16px;font-family:'Fredoka One',cursive;font-size:0.92rem;cursor:pointer;flex-shrink:0;}
.prog-wrap{background:white;border-radius:14px;padding:13px 15px;box-shadow:var(--shadow);margin-bottom:13px;}
.prog-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:7px;}
.prog-label{font-family:'Fredoka One',cursive;color:var(--blue);font-size:0.98rem;}
.prog-nums{font-size:0.82rem;font-weight:800;color:var(--blue-light);}
.prog-bar{background:var(--line);border-radius:10px;height:9px;overflow:hidden;}
.prog-fill{background:linear-gradient(90deg,var(--blue),var(--blue-light));border-radius:10px;height:100%;transition:width 0.3s ease;}
.prog-fill.full{background:linear-gradient(90deg,var(--green-dark),var(--green));}
.cat-bar{display:flex;gap:6px;overflow-x:auto;padding-bottom:6px;margin-bottom:13px;scrollbar-width:none;}
.cat-bar::-webkit-scrollbar{display:none;}
.cb{flex-shrink:0;padding:6px 13px;border-radius:20px;font-size:0.77rem;font-weight:700;border:2px solid var(--line);background:white;color:#666;cursor:pointer;transition:all 0.15s;white-space:nowrap;}
.cb.act{background:var(--blue);color:white;border-color:var(--blue);}
.cat-section{margin-bottom:18px;}
.cat-title{display:flex;align-items:center;gap:8px;margin-bottom:10px;padding:9px 13px;background:var(--blue);border-radius:10px;}
.ct-ico{font-size:1.1rem;} .ct-name{font-family:'Fredoka One',cursive;color:white;font-size:1rem;font-weight:400;flex:1;text-transform:uppercase;letter-spacing:1px;}
.ct-badge{font-size:0.7rem;background:rgba(255,255,255,0.25);color:white;border-radius:10px;padding:2px 9px;font-weight:800;}
.ct-badge.has{background:white;color:var(--blue);}
.cat-title-edit{display:none;align-items:center;gap:7px;margin-bottom:10px;padding:8px;background:white;border-radius:12px;border:2px solid var(--orange);}
.cat-title-edit.show{display:flex;}
.ed-grp-ico{width:42px;border:1.5px solid var(--line);border-radius:8px;padding:5px 4px;font-size:1.1rem;text-align:center;outline:none;background:var(--bg);}
.ed-grp-name{flex:1;border:1.5px solid var(--line);border-radius:8px;padding:7px 10px;font-family:'Fredoka One',cursive;font-size:0.95rem;color:var(--blue);outline:none;background:var(--bg);}
.btn-del-grp{background:#fff0f0;border:1.5px solid #ffc8c8;color:var(--red);border-radius:8px;padding:6px 9px;font-size:0.85rem;cursor:pointer;flex-shrink:0;font-weight:700;}
.btn-del-grp:hover{background:var(--red);color:white;}
.item-card{background:white;border-radius:12px;margin-bottom:7px;box-shadow:var(--shadow);border:2px solid var(--line);overflow:hidden;transition:border-color 0.2s,box-shadow 0.2s;}
.item-card.needed{border-color:var(--blue);box-shadow:0 3px 14px rgba(26,63,168,0.15);}
.item-card.edit-mode{border-color:var(--orange);}
.item-top{display:flex;align-items:center;gap:9px;padding:11px 12px 9px 12px;}
.chk{width:28px;height:28px;min-width:28px;border-radius:8px;border:2px solid var(--line);background:white;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:15px;color:white;transition:all 0.17s;user-select:none;}
.item-card.needed .chk{background:var(--blue);border-color:var(--blue);}
.item-info{flex:1;cursor:pointer;min-width:0;}
.item-name{font-weight:900;font-size:0.9rem;color:var(--blue);text-transform:uppercase;letter-spacing:0.5px;}
.item-code{font-size:0.7rem;color:#a0b0d0;font-weight:700;margin-top:1px;}
.stock-pills{display:flex;gap:3px;flex-shrink:0;}
.sp{width:28px;height:26px;border:2px solid var(--line);border-radius:7px;background:white;font-size:13px;cursor:pointer;display:flex;align-items:center;justify-content:center;opacity:0.4;transition:all 0.15s;}
.sp:hover{opacity:0.8;transform:scale(1.1);}
.sp.on{opacity:1;border-color:transparent;}
.sp.b.on{background:#ffe0e2;border-color:var(--red);}
.sp.m.on{background:#fff0cc;border-color:var(--orange);}
.sp.a.on{background:#d4f5e2;border-color:var(--green-dark);}
.item-top-edit{display:none;align-items:center;gap:6px;padding:9px 11px 7px 11px;background:rgba(245,166,35,0.04);}
.item-top-edit.show{display:flex;}
.ed-item-name{flex:2;border:1.5px solid var(--line);border-radius:8px;padding:7px 9px;font-family:'Nunito',sans-serif;font-size:0.88rem;font-weight:700;color:var(--text);outline:none;min-width:0;background:var(--bg);}
.ed-item-code{width:80px;flex-shrink:0;border:1.5px solid var(--line);border-radius:8px;padding:7px 7px;font-family:'Nunito',sans-serif;font-size:0.85rem;color:var(--text);outline:none;background:var(--bg);}
.btn-del-item{background:#fff0f0;border:1.5px solid #ffc8c8;color:var(--red);border-radius:8px;padding:6px 8px;font-size:0.9rem;cursor:pointer;flex-shrink:0;}
.btn-del-item:hover{background:var(--red);color:white;}
.item-obs{padding:0 12px 10px 49px;}
.obs-input{width:100%;border:1.5px solid var(--line);border-radius:9px;padding:7px 10px;font-family:'Nunito',sans-serif;font-size:0.83rem;color:var(--text);outline:none;resize:none;background:#fafbff;line-height:1.4;}
.obs-input:focus{border-color:var(--blue);background:white;}
.obs-input::placeholder{color:#c0cce8;font-style:italic;}
.btn-add-item-inline{display:none;width:100%;align-items:center;justify-content:center;gap:6px;background:var(--bg);border:1.5px dashed var(--line);border-radius:9px;padding:9px;font-family:'Nunito',sans-serif;font-size:0.82rem;font-weight:700;color:#8890b0;cursor:pointer;transition:all 0.15s;margin-top:4px;}
.btn-add-item-inline.show{display:flex;}
.btn-add-item-inline:hover{border-color:var(--blue);color:var(--blue);background:#eef2ff;}
.btn-add-group-inline{display:none;width:100%;align-items:center;justify-content:center;gap:8px;background:white;border:2px dashed #b0c0e8;border-radius:14px;padding:13px;font-family:'Fredoka One',cursive;font-size:0.98rem;color:var(--blue-light);cursor:pointer;transition:all 0.15s;margin-bottom:12px;}
.btn-add-group-inline.show{display:flex;}
.btn-add-group-inline:hover{background:#eef2ff;border-color:var(--blue);}
.summary-row{display:flex;gap:8px;margin-bottom:12px;}
.sr{flex:1;background:white;border-radius:13px;padding:12px 8px;text-align:center;box-shadow:var(--shadow);}
.sr-num{font-family:'Fredoka One',cursive;font-size:1.55rem;line-height:1;color:var(--blue);}
.sr.r .sr-num{color:var(--red);} .sr.g .sr-num{color:var(--green-dark);}
.sr-label{font-size:0.63rem;font-weight:800;color:#8893b0;text-transform:uppercase;letter-spacing:0.5px;margin-top:2px;}
.btn-zap{width:100%;background:linear-gradient(135deg,var(--green) 0%,var(--green-dark) 100%);color:white;border:none;border-radius:13px;padding:14px 18px;font-family:'Fredoka One',cursive;font-size:1.08rem;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:9px;box-shadow:0 4px 14px rgba(37,211,102,0.28);transition:transform 0.14s;}
.btn-zap:hover{transform:translateY(-2px);}
.btn-ghost{width:100%;background:transparent;border:2px solid var(--line);color:#aab;border-radius:11px;padding:9px;font-family:'Nunito',sans-serif;font-weight:700;font-size:0.82rem;cursor:pointer;margin-top:7px;transition:all 0.15s;}
.btn-ghost:hover{border-color:var(--red);color:var(--red);}
.boss-header{background:linear-gradient(135deg,#7c3a00 0%,var(--orange) 100%);border-radius:15px;padding:14px 16px;margin-bottom:14px;display:flex;align-items:center;gap:12px;box-shadow:0 4px 18px rgba(245,166,35,0.28);}
.boss-crown{font-size:2.1rem;}
.bh-text h2{font-family:'Fredoka One',cursive;color:white;font-size:1.12rem;}
.bh-text p{font-size:0.71rem;color:rgba(255,255,255,0.7);font-weight:700;margin-top:2px;}
.boss-stats{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-bottom:12px;}
.bstat{background:white;border-radius:13px;padding:12px 8px;text-align:center;box-shadow:var(--shadow);border-top:3px solid var(--blue);}
.bstat.r{border-top-color:var(--red);} .bstat.g{border-top-color:var(--green);} .bstat.gold{border-top-color:var(--orange);}
.bstat-num{font-family:'Fredoka One',cursive;font-size:1.4rem;color:var(--blue);line-height:1;}
.bstat.r .bstat-num{color:var(--red);} .bstat.g .bstat-num{color:var(--green-dark);} .bstat.gold .bstat-num{color:var(--orange-dark);font-size:1.05rem;}
.bstat-label{font-size:0.6rem;font-weight:800;color:#8893b0;text-transform:uppercase;letter-spacing:0.5px;margin-top:2px;}
.tab-bar{display:flex;gap:7px;margin-bottom:12px;}
.tb{flex:1;padding:9px;border-radius:11px;border:2px solid var(--line);background:white;font-family:'Nunito',sans-serif;font-weight:800;font-size:0.8rem;color:#8890b0;cursor:pointer;transition:all 0.15s;text-align:center;}
.tb.act{background:var(--blue);color:white;border-color:var(--blue);}
.func-group-card{background:white;border-radius:15px;box-shadow:var(--shadow);overflow:hidden;margin-bottom:14px;}
.fgc-header{background:var(--blue);padding:12px 16px;display:flex;align-items:center;justify-content:space-between;}
.fgc-name{font-family:'Fredoka One',cursive;color:white;font-size:1.05rem;}
.fgc-meta{font-size:0.7rem;color:rgba(255,255,255,0.7);font-weight:700;}
.fgc-body{padding:10px 11px;}
.pitem{display:grid;grid-template-columns:28px 1fr auto;gap:8px;align-items:center;padding:9px 10px;border-radius:10px;margin-bottom:6px;background:var(--bg);border:2px solid var(--line);transition:all 0.2s;}
.pitem.bought{background:#f0fff5;border-color:#a8e6bf;opacity:0.75;}
.pitem-chk{width:26px;height:26px;border-radius:7px;border:2px solid var(--line);background:white;display:flex;align-items:center;justify-content:center;font-size:13px;color:white;transition:all 0.17s;flex-shrink:0;cursor:pointer;}
.pitem.bought .pitem-chk{background:var(--green-dark);border-color:var(--green-dark);}
.pitem-info{min-width:0;cursor:pointer;}
.pitem-name{font-weight:800;font-size:0.88rem;color:var(--blue);text-transform:uppercase;letter-spacing:0.3px;}
.pitem.bought .pitem-name{text-decoration:line-through;color:#8890b0;}
.pitem-code{font-size:0.68rem;color:#a0b0d0;font-weight:700;}
.pitem-obs{font-size:0.7rem;color:#7080a0;font-style:italic;margin-top:1px;}
.pitem-stock-badge{font-size:0.68rem;font-weight:700;margin-top:2px;}
.pitem-stock-badge.baixo{color:var(--red);} .pitem-stock-badge.medio{color:var(--orange-dark);} .pitem-stock-badge.alto{color:var(--green-dark);}
.pitem-inputs{display:flex;flex-direction:column;gap:4px;flex-shrink:0;min-width:130px;}
.pitem-row2{display:flex;gap:4px;}
.pitem-qty{width:52px;border:1.5px solid var(--line);border-radius:7px;padding:5px 6px;font-family:'Nunito',sans-serif;font-size:0.82rem;font-weight:700;text-align:center;outline:none;color:var(--text);background:white;}
.pitem-qty:focus{border-color:var(--blue);}
.pitem-unit{width:60px;border:1.5px solid var(--line);border-radius:7px;padding:5px 4px;font-family:'Nunito',sans-serif;font-size:0.78rem;color:var(--text);outline:none;background:white;}
.pitem-price-wrap{display:flex;align-items:center;gap:3px;}
.price-symbol{font-size:0.75rem;font-weight:800;color:#8890b0;}
.pitem-price{width:82px;border:1.5px solid var(--line);border-radius:7px;padding:5px 7px;font-family:'Nunito',sans-serif;font-size:0.82rem;font-weight:700;text-align:right;outline:none;color:var(--text);background:white;}
.pitem-price:focus{border-color:var(--green-dark);}
.pitem.bought .pitem-qty,.pitem.bought .pitem-unit,.pitem.bought .pitem-price{background:#f0fff5;border-color:#a8e6bf;}
.totals-bar{background:linear-gradient(135deg,var(--blue-dark),var(--blue));border-radius:13px;padding:12px 15px;margin:8px 0;display:flex;justify-content:space-between;align-items:center;}
.tb-item{text-align:center;} .tb-num{font-family:'Fredoka One',cursive;font-size:1.25rem;color:white;line-height:1;} .tb-label{font-size:0.6rem;font-weight:700;color:rgba(255,255,255,0.65);text-transform:uppercase;letter-spacing:0.6px;} .tb-div{width:1px;height:34px;background:rgba(255,255,255,0.2);}
.grand-total-bar{background:linear-gradient(135deg,#1a5c1a,var(--green-dark));border-radius:13px;padding:14px 16px;display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;}
.gt-label{font-family:'Fredoka One',cursive;color:white;font-size:1rem;} .gt-value{font-family:'Fredoka One',cursive;color:white;font-size:1.5rem;}
.no-lists{text-align:center;padding:34px 20px;color:#aab;} .nl-ico{font-size:2.7rem;margin-bottom:7px;}
.boss-btn-zap{width:100%;background:linear-gradient(135deg,var(--green) 0%,var(--green-dark) 100%);color:white;border:none;border-radius:11px;padding:11px;font-family:'Fredoka One',cursive;font-size:0.93rem;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:7px;margin-top:8px;transition:transform 0.13s;box-shadow:0 3px 12px rgba(37,211,102,0.2);}
.boss-btn-zap:hover{transform:translateY(-2px);}
.pass-box{background:white;border-radius:15px;box-shadow:var(--shadow);padding:15px 13px;margin-bottom:11px;}
.pass-box h3{font-family:'Fredoka One',cursive;color:var(--blue);margin-bottom:11px;font-size:0.95rem;font-weight:400;}
.btn-gold{width:100%;background:linear-gradient(135deg,#7c3a00,var(--orange));color:white;border:none;border-radius:11px;padding:12px;font-family:'Fredoka One',cursive;font-size:0.98rem;cursor:pointer;}
.toast{position:fixed;bottom:22px;left:50%;transform:translateX(-50%) translateY(80px);background:var(--blue-dark);color:white;padding:10px 22px;border-radius:30px;font-weight:700;font-size:0.85rem;box-shadow:0 4px 20px rgba(0,0,0,0.2);transition:transform 0.35s cubic-bezier(0.34,1.56,0.64,1);z-index:9999;white-space:nowrap;}
.toast.show{transform:translateX(-50%) translateY(0);}
.toast.ok{background:var(--green-dark);} .toast.err{background:var(--red);}
svg.wa{width:18px;height:18px;fill:white;flex-shrink:0;}
</style>
</head>
<body>
<div class="loading-overlay hidden" id="loading"><div class="loading-box"><div class="spinner"></div><p id="loading-msg">Carregando...</p></div></div>
<div id="screen-login">
  <div class="ll"><div class="ll-badge">M</div><h1>Comercial <span>MiniPreço</span></h1><p>Sistema de Lista de Compras</p></div>
  <div class="role-cards">
    <div class="rc sel" id="rc-func" onclick="selRole('func')"><div class="rc-ico">👷</div><div class="rc-t">Funcionário</div><div class="rc-s">Fazer lista</div></div>
    <div class="rc" id="rc-boss" onclick="selRole('boss')"><div class="rc-ico">👑</div><div class="rc-t">Patrão</div><div class="rc-s">Ver tudo</div></div>
  </div>
  <div class="login-box">
    <div class="lb-title" id="lb-title">🔐 Entrar como Funcionário</div>
    <div class="lb-err" id="lb-err">Senha incorreta!</div>
    <div id="name-row"><div class="fl">Seu Nome</div><input class="fi" id="li-name" type="text" placeholder="Ex: João Silva" onkeydown="if(event.key==='Enter')doLogin()"></div>
    <div class="fl">Senha</div>
    <input class="fi" id="li-pass" type="password" placeholder="Digite sua senha" onkeydown="if(event.key==='Enter')doLogin()">
    <button class="btn-blue" id="btn-login">Entrar →</button>
  </div>
</div>
<div id="screen-app" class="hidden">
  <header><div class="hi">
    <div class="h-logo"><div class="h-badge">M</div><div class="h-text"><h1>Comercial <span>MiniPreço</span></h1><p id="h-sub">Lista de Compras</p></div></div>
    <div class="user-pill" onclick="doLogout()"><span class="up-ico" id="h-ico">👷</span><div><div class="up-name" id="h-name">—</div><div class="up-role" id="h-role">Funcionário</div></div><span class="up-out">⏻</span></div>
  </div></header>
  <div class="wrap">
    <div id="view-func">
      <div class="func-toolbar"><span class="func-toolbar-title">🛒 Lista da Feira</span><button class="btn-toggle-edit" id="btn-toggle-edit">✏️ Editar</button></div>
      <div class="save-bar" id="save-bar"><span class="save-bar-text">✏️ Modo edição ativo</span><button class="btn-save-inline" id="btn-save-inline">💾 Salvar</button></div>
      <div class="prog-wrap" id="prog-wrap"><div class="prog-top"><span class="prog-label">Itens para Comprar</span><span class="prog-nums" id="prog-txt">0 selecionados</span></div><div class="prog-bar"><div class="prog-fill" id="prog-fill" style="width:0%"></div></div></div>
      <div class="cat-bar" id="cat-bar"></div>
      <div id="items-wrap"></div>
      <button class="btn-add-group-inline" id="btn-add-group">➕ Adicionar Novo Grupo</button>
      <div class="summary-row" id="summary-row">
        <div class="sr"><div class="sr-num" id="sr-sel">0</div><div class="sr-label">Selecionados</div></div>
        <div class="sr r"><div class="sr-num" id="sr-baixo">0</div><div class="sr-label">Est. Baixo</div></div>
        <div class="sr g"><div class="sr-num" id="sr-ok">0</div><div class="sr-label">Est. OK</div></div>
      </div>
      <button class="btn-zap" id="btn-enviar"><svg class="wa" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>Enviar Lista ao Patrão</button>
      <button class="btn-ghost" id="btn-reset">🔄 Limpar seleções</button>
    </div>
    <div id="view-boss" class="hidden">
      <div class="boss-header"><div class="boss-crown">👑</div><div class="bh-text"><h2>Painel do Patrão</h2><p>Listas em tempo real • Controle de gastos</p></div></div>
      <div class="boss-stats">
        <div class="bstat"><div class="bstat-num" id="bs-listas">0</div><div class="bstat-label">Listas Recebidas</div></div>
        <div class="bstat r"><div class="bstat-num" id="bs-itens">0</div><div class="bstat-label">Total de Itens</div></div>
        <div class="bstat g"><div class="bstat-num" id="bs-comprados">0</div><div class="bstat-label">Já Comprados</div></div>
        <div class="bstat gold"><div class="bstat-num" id="bs-total">R$ 0,00</div><div class="bstat-label">Total Gasto</div></div>
      </div>
      <div class="tab-bar">
        <button class="tb act" id="tb-l" onclick="bossTab('listas')">🛒 Compras</button>
        <button class="tb" id="tb-c" onclick="bossTab('config')">⚙️ Config</button>
      </div>
      <div id="boss-listas"><div id="boss-container"></div><button class="boss-btn-zap" id="btn-zap-tudo"><svg class="wa" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>Resumo Completo → WhatsApp</button></div>
      <div id="boss-config" class="hidden">
        <div class="pass-box"><h3>👷 Senha dos Funcionários</h3><div style="margin-bottom:10px"><div class="fl">Nova senha</div><input class="fi" id="np-func" type="password" placeholder="Mínimo 4 caracteres"></div><button class="btn-blue" onclick="trocarSenha('func')">💾 Salvar</button></div>
        <div class="pass-box"><h3>👑 Senha do Patrão</h3><div style="margin-bottom:10px"><div class="fl">Senha atual</div><input class="fi" id="cp-boss" type="password"></div><div style="margin-bottom:10px"><div class="fl">Nova senha</div><input class="fi" id="np-boss" type="password"></div><button class="btn-gold" onclick="trocarSenha('boss')">💾 Salvar</button></div>
        <div class="pass-box"><h3>🗑️ Limpar Histórico</h3><p style="font-size:0.8rem;color:#8890b0;margin-bottom:10px">Apaga todas as listas e dados de compra.</p><button class="btn-ghost" style="width:100%" onclick="limparTudo()">🗑️ Apagar Tudo</button></div>
      </div>
    </div>
  </div>
</div>
<div class="toast" id="toast"></div>
<script>
const UNITS=['un','kg','g','cx','pct','dz','maço','cacho','L','ml','frd','bd'];
async function api(m,p,b){const o={method:m,headers:{'Content-Type':'application/json'}};if(b)o.body=JSON.stringify(b);const r=await fetch(p,o);return r.json();}
let CATALOG=[],LISTS=[],PURCHASE={},curRole=null,curUser=null,selRoleStr='func',activeCat='all',editMode=false,IS={},pollInterval=null;
function showLoad(m){document.getElementById('loading').classList.remove('hidden');document.getElementById('loading-msg').textContent=m||'Aguarde...';}
function hideLoad(){document.getElementById('loading').classList.add('hidden');}
function toast(m,t=''){const el=document.getElementById('toast');el.textContent=m;el.className='toast show'+(t?' '+t:'');clearTimeout(el._t);el._t=setTimeout(()=>{el.className='toast';},2600);}
function selRole(r){selRoleStr=r;document.getElementById('rc-func').classList.toggle('sel',r==='func');document.getElementById('rc-boss').classList.toggle('sel',r==='boss');document.getElementById('lb-title').textContent=r==='func'?'🔐 Entrar como Funcionário':'👑 Entrar como Patrão';document.getElementById('name-row').style.display=r==='func'?'block':'none';document.getElementById('lb-err').style.display='none';}
async function doLogin(){
  const name=document.getElementById('li-name').value.trim();
  const pass=document.getElementById('li-pass').value;
  const err=document.getElementById('lb-err');err.style.display='none';
  if(selRoleStr==='func'&&!name){toast('⚠️ Digite seu nome!');return;}
  showLoad('Verificando...');
  try{
    const r=await api('POST','/api/login',{role:selRoleStr,pass});
    if(!r.ok){hideLoad();err.style.display='block';return;}
    curRole=selRoleStr;curUser=name||(selRoleStr==='boss'?'Patrão':'');
    CATALOG=await api('GET','/api/catalog');
    IS={};CATALOG.forEach((g,gi)=>g.items.forEach((_,ii)=>{IS[gi+'-'+ii]={needed:false,stock:'',obs:''}}));
    if(curRole==='boss'){LISTS=await api('GET','/api/lists');PURCHASE=await api('GET','/api/purchase');}
    hideLoad();
    document.getElementById('h-ico').textContent=curRole==='func'?'👷':'👑';
    document.getElementById('h-role').textContent=curRole==='func'?'Funcionário':'Patrão';
    document.getElementById('h-sub').textContent=curRole==='func'?'Fazer Lista da Feira':'Painel de Controle';
    document.getElementById('h-name').textContent=curUser;
    document.getElementById('screen-login').classList.add('hidden');
    document.getElementById('screen-app').classList.remove('hidden');
    document.getElementById('li-pass').value='';
    if(curRole==='func'){document.getElementById('view-func').classList.remove('hidden');document.getElementById('view-boss').classList.add('hidden');editMode=false;buildFuncView();}
    else{document.getElementById('view-func').classList.add('hidden');document.getElementById('view-boss').classList.remove('hidden');renderBoss();startPolling();}
  }catch(e){hideLoad();toast('❌ Erro de conexão','err');}
}
function doLogout(){if(!confirm('Deseja sair?'))return;stopPolling();curRole=null;curUser=null;editMode=false;document.getElementById('li-pass').value='';document.getElementById('li-name').value='';document.getElementById('screen-login').classList.remove('hidden');document.getElementById('screen-app').classList.add('hidden');}
function startPolling(){pollInterval=setInterval(async()=>{try{LISTS=await api('GET','/api/lists');PURCHASE=await api('GET','/api/purchase');renderBoss();}catch{}},15000);}
function stopPolling(){if(pollInterval){clearInterval(pollInterval);pollInterval=null;}}

function buildFuncView(){
  buildCatBar();const wrap=document.getElementById('items-wrap');wrap.innerHTML='';
  CATALOG.forEach((grp,gi)=>{
    const sec=document.createElement('div');sec.className='cat-section';sec.dataset.gi=gi;
    const tn=document.createElement('div');tn.className='cat-title';tn.innerHTML='<span class="ct-ico">'+grp.ico+'</span><span class="ct-name">'+grp.cat.replace(/^\S+\s*/,'')+'</span><span class="ct-badge" id="badge-'+gi+'">0/'+grp.items.length+'</span>';
    const te=document.createElement('div');te.className='cat-title-edit';
    const icoIn=document.createElement('input');icoIn.className='ed-grp-ico';icoIn.type='text';icoIn.value=grp.ico;icoIn.maxLength=4;
    const nmIn=document.createElement('input');nmIn.className='ed-grp-name';nmIn.type='text';nmIn.value=grp.cat.replace(/^\S+\s*/,'');nmIn.placeholder='Nome do grupo';
    const delG=document.createElement('button');delG.className='btn-del-grp';delG.textContent='🗑 Excluir';delG.addEventListener('click',()=>{if(confirm('Excluir grupo?'))sec.remove();});
    te.appendChild(icoIn);te.appendChild(nmIn);te.appendChild(delG);sec.appendChild(tn);sec.appendChild(te);
    grp.items.forEach((item,ii)=>sec.appendChild(buildItemCard(item,gi,ii)));
    const aib=document.createElement('button');aib.className='btn-add-item-inline';aib.innerHTML='<span>➕</span><span>Adicionar produto</span>';
    aib.addEventListener('click',()=>{const nc=buildNewItemCard();sec.insertBefore(nc,aib);nc.querySelector('input').focus();});
    sec.appendChild(aib);wrap.appendChild(sec);
  });
  wrap.addEventListener('click',function(e){if(editMode)return;const el=e.target.closest('[data-action]');if(!el)return;if(el.dataset.action==='toggle')doToggle(el.dataset.key);if(el.dataset.action==='stock')doStock(el.dataset.key,el.dataset.val);});
  updateSummary();
}
function buildItemCard(item,gi,ii){
  const key=gi+'-'+ii;const card=document.createElement('div');card.className='item-card';card.dataset.key=key;
  const tn=document.createElement('div');tn.className='item-top';
  const chk=document.createElement('div');chk.className='chk';chk.id='chk-'+key;chk.dataset.action='toggle';chk.dataset.key=key;
  const inf=document.createElement('div');inf.className='item-info';inf.dataset.action='toggle';inf.dataset.key=key;
  const nm=document.createElement('div');nm.className='item-name';nm.textContent=item.name;
  const cd=document.createElement('div');cd.className='item-code';cd.textContent=item.code?'CÓD. '+item.code:'';
  inf.appendChild(nm);inf.appendChild(cd);
  const pills=document.createElement('div');pills.className='stock-pills';
  ['b','m','a'].forEach(t=>{const btn=document.createElement('button');btn.className='sp '+t;btn.id='sp'+t+'-'+key;btn.dataset.action='stock';btn.dataset.key=key;btn.dataset.val=t==='b'?'baixo':t==='m'?'medio':'alto';btn.textContent=t==='b'?'🔴':t==='m'?'🟡':'🟢';pills.appendChild(btn);});
  tn.appendChild(chk);tn.appendChild(inf);tn.appendChild(pills);
  const te=document.createElement('div');te.className='item-top-edit';
  const enm=document.createElement('input');enm.className='ed-item-name';enm.type='text';enm.value=item.name;enm.placeholder='Nome do produto';
  const ecd=document.createElement('input');ecd.className='ed-item-code';ecd.type='text';ecd.value=item.code||'';ecd.placeholder='Cód. ERP';
  const del=document.createElement('button');del.className='btn-del-item';del.textContent='🗑';del.addEventListener('click',()=>card.remove());
  te.appendChild(enm);te.appendChild(ecd);te.appendChild(del);
  const od=document.createElement('div');od.className='item-obs';
  const ta=document.createElement('textarea');ta.className='obs-input';ta.rows=2;ta.placeholder='Observação: ex: quase acabando, tem bastante...';ta.dataset.key=key;
  ta.addEventListener('input',function(){if(IS[this.dataset.key])IS[this.dataset.key].obs=this.value;});
  od.appendChild(ta);card.appendChild(tn);card.appendChild(te);card.appendChild(od);return card;
}
function buildNewItemCard(){const card=document.createElement('div');card.className='item-card edit-mode';card.dataset.key='new-'+Date.now();const te=document.createElement('div');te.className='item-top-edit show';const enm=document.createElement('input');enm.className='ed-item-name';enm.type='text';enm.placeholder='Nome do produto';const ecd=document.createElement('input');ecd.className='ed-item-code';ecd.type='text';ecd.placeholder='Cód. ERP';const del=document.createElement('button');del.className='btn-del-item';del.textContent='🗑';del.addEventListener('click',()=>card.remove());te.appendChild(enm);te.appendChild(ecd);te.appendChild(del);card.appendChild(te);return card;}
function setEditMode(on){editMode=on;const btn=document.getElementById('btn-toggle-edit');btn.classList.toggle('active',on);btn.textContent=on?'✅ Sair':'✏️ Editar';document.getElementById('save-bar').classList.toggle('show',on);document.getElementById('btn-add-group').classList.toggle('show',on);document.querySelectorAll('#items-wrap .cat-section').forEach(sec=>{sec.querySelector('.cat-title').style.display=on?'none':'flex';const te=sec.querySelector('.cat-title-edit');if(te)te.classList.toggle('show',on);sec.querySelectorAll('.item-card').forEach(card=>{card.classList.toggle('edit-mode',on);const tn=card.querySelector('.item-top');if(tn)tn.style.display=on?'none':'flex';const te2=card.querySelector('.item-top-edit');if(te2)te2.classList.toggle('show',on);const od=card.querySelector('.item-obs');if(od)od.style.display=on?'none':'block';});const aib=sec.querySelector('.btn-add-item-inline');if(aib)aib.classList.toggle('show',on);});document.getElementById('prog-wrap').style.display=on?'none':'block';document.getElementById('summary-row').style.display=on?'none':'flex';}
async function saveCatalogFromView(){const newCat=[];document.querySelectorAll('#items-wrap .cat-section').forEach(sec=>{const ico=(sec.querySelector('.ed-grp-ico')||{}).value||'📦';const name=((sec.querySelector('.ed-grp-name')||{}).value||'').trim();if(!name)return;const items=[];sec.querySelectorAll('.item-card').forEach(card=>{const n=(card.querySelector('.ed-item-name')||{}).value||'';const c=(card.querySelector('.ed-item-code')||{}).value||'';if(n.trim())items.push({name:n.trim().toUpperCase(),code:c.trim()});});if(!items.length)return;newCat.push({cat:ico.trim()+' '+name.trim().toUpperCase(),ico:ico.trim(),items});});if(!newCat.length){toast('⚠️ Nenhum grupo válido!','err');return;}showLoad('Salvando...');try{await api('POST','/api/catalog',newCat);CATALOG=newCat;IS={};CATALOG.forEach((g,gi)=>g.items.forEach((_,ii)=>{IS[gi+'-'+ii]={needed:false,stock:'',obs:''}}));setEditMode(false);buildFuncView();toast('✅ Catálogo salvo!','ok');}catch{toast('❌ Erro ao salvar','err');}hideLoad();}
function addNewGroup(){const wrap=document.getElementById('items-wrap');const sec=document.createElement('div');sec.className='cat-section';sec.dataset.gi='new'+Date.now();const tn=document.createElement('div');tn.className='cat-title';tn.style.display='none';tn.innerHTML='<span class="ct-ico">🆕</span><span class="ct-name">NOVO GRUPO</span>';const te=document.createElement('div');te.className='cat-title-edit show';const icoIn=document.createElement('input');icoIn.className='ed-grp-ico';icoIn.type='text';icoIn.value='🆕';icoIn.maxLength=4;const nmIn=document.createElement('input');nmIn.className='ed-grp-name';nmIn.type='text';nmIn.value='';nmIn.placeholder='Nome do grupo';const delG=document.createElement('button');delG.className='btn-del-grp';delG.textContent='🗑 Excluir';delG.addEventListener('click',()=>{if(confirm('Excluir?'))sec.remove();});te.appendChild(icoIn);te.appendChild(nmIn);te.appendChild(delG);sec.appendChild(tn);sec.appendChild(te);const aib=document.createElement('button');aib.className='btn-add-item-inline show';aib.innerHTML='<span>➕</span><span>Adicionar produto</span>';aib.addEventListener('click',()=>{const nc=buildNewItemCard();sec.insertBefore(nc,aib);nc.querySelector('input').focus();});sec.appendChild(aib);wrap.insertBefore(sec,document.getElementById('btn-add-group'));setTimeout(()=>nmIn.focus(),50);sec.scrollIntoView({behavior:'smooth'});}
function doToggle(key){if(editMode)return;const s=IS[key];if(!s)return;s.needed=!s.needed;const card=document.querySelector('.item-card[data-key="'+key+'"]');if(card)card.classList.toggle('needed',s.needed);const chk=document.getElementById('chk-'+key);if(chk)chk.textContent=s.needed?'✓':'';updateSummary();updateBadge(key);refreshCatBar();}
function doStock(key,val){const s=IS[key];if(!s)return;s.stock=(s.stock===val)?'':val;['b','m','a'].forEach(t=>{const sp=document.getElementById('sp'+t+'-'+key);if(sp)sp.classList.toggle('on',s.stock===(t==='b'?'baixo':t==='m'?'medio':'alto'));});updateSummary();}
function updateBadge(key){const gi=key.split('-')[0];const grp=CATALOG[gi];if(!grp)return;const sel=grp.items.map((_,ii)=>IS[gi+'-'+ii]).filter(s=>s&&s.needed).length;const badge=document.getElementById('badge-'+gi);if(badge){badge.textContent=sel+'/'+grp.items.length;badge.classList.toggle('has',sel>0);}}
function buildCatBar(){const bar=document.getElementById('cat-bar');bar.innerHTML='';const tb=document.createElement('div');tb.className='cb act';tb.dataset.cat='all';tb.textContent='📋 Todos';bar.appendChild(tb);CATALOG.forEach((g,gi)=>{const btn=document.createElement('div');btn.className='cb';btn.dataset.cat=String(gi);btn.id='catbtn-'+gi;btn.textContent=g.cat;bar.appendChild(btn);});bar.addEventListener('click',function(e){const btn=e.target.closest('.cb');if(!btn)return;const cat=btn.dataset.cat;activeCat=cat;bar.querySelectorAll('.cb').forEach(b=>b.classList.toggle('act',b.dataset.cat===cat));document.querySelectorAll('#items-wrap .cat-section').forEach(sec=>{sec.style.display=(cat==='all'||sec.dataset.gi===cat)?'':'none';});});}
function refreshCatBar(){CATALOG.forEach((g,gi)=>{const sel=g.items.map((_,ii)=>IS[gi+'-'+ii]).filter(s=>s&&s.needed).length;const btn=document.getElementById('catbtn-'+gi);if(btn)btn.textContent=g.cat+(sel>0?' ('+sel+')':'');});const ts=Object.values(IS).filter(s=>s.needed).length;const tb=document.querySelector('#cat-bar .cb[data-cat="all"]');if(tb)tb.textContent='📋 Todos'+(ts>0?' ('+ts+')':'');}
function updateSummary(){const all=Object.values(IS);const total=CATALOG.reduce((a,g)=>a+g.items.length,0)||1;const sel=all.filter(s=>s.needed).length;const baixo=all.filter(s=>s.needed&&s.stock==='baixo').length;const ok=all.filter(s=>s.needed&&s.stock==='alto').length;document.getElementById('sr-sel').textContent=sel;document.getElementById('sr-baixo').textContent=baixo;document.getElementById('sr-ok').textContent=ok;document.getElementById('prog-txt').textContent=sel+' selecionado'+(sel!==1?'s':'');const pct=Math.round(sel/total*100);const fill=document.getElementById('prog-fill');fill.style.width=pct+'%';fill.className='prog-fill'+(pct===100?' full':'');}
async function funcEnviar(){if(editMode){toast('⚠️ Saia do modo edição!','err');return;}const needed=[];CATALOG.forEach((g,gi)=>g.items.forEach((item,ii)=>{const s=IS[gi+'-'+ii];if(s&&s.needed)needed.push({cat:g.cat,name:item.name,code:item.code,stock:s.stock,obs:s.obs});}));if(!needed.length){toast('⚠️ Selecione pelo menos um item!');return;}const now=new Date();const lista={funcionario:curUser,data:now.toLocaleDateString('pt-BR'),hora:now.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}),items:needed};showLoad('Enviando...');try{await api('POST','/api/lists',lista);let msg='🛒 *LISTA – '+curUser+'* | 📅 '+lista.data+' '+lista.hora+'\n📊 '+needed.length+' itens\n\n';const cats=[...new Set(needed.map(i=>i.cat))];cats.forEach(cat=>{msg+='*'+cat+'*\n';needed.filter(i=>i.cat===cat).forEach(it=>{const stk=it.stock==='baixo'?'🔴':it.stock==='medio'?'🟡':it.stock==='alto'?'🟢':'';const cod=it.code?'['+it.code+'] ':'';msg+='  ✅ '+cod+it.name+(stk?' '+stk:'')+'\n';if(it.obs)msg+='     📝 '+it.obs+'\n';});msg+='\n';});hideLoad();window.open('https://wa.me/?text='+encodeURIComponent(msg),'_blank');toast('✅ Lista salva e enviada!','ok');}catch{hideLoad();toast('❌ Erro ao enviar','err');}}
function funcReset(){if(editMode){toast('⚠️ Saia do modo edição!','err');return;}if(!confirm('Limpar seleções?'))return;CATALOG.forEach((g,gi)=>g.items.forEach((_,ii)=>{const key=gi+'-'+ii;IS[key]={needed:false,stock:'',obs:''};const card=document.querySelector('.item-card[data-key="'+key+'"]');if(card){card.classList.remove('needed');const chk=document.getElementById('chk-'+key);if(chk)chk.textContent='';['b','m','a'].forEach(t=>{const sp=document.getElementById('sp'+t+'-'+key);if(sp)sp.classList.remove('on');});const ta=card.querySelector('textarea');if(ta)ta.value='';}const badge=document.getElementById('badge-'+gi);if(badge){badge.textContent='0/'+g.items.length;badge.classList.remove('has');}}));updateSummary();refreshCatBar();toast('🔄 Lista limpa!');}

function bossTab(t){document.getElementById('boss-listas').classList.toggle('hidden',t!=='listas');document.getElementById('boss-config').classList.toggle('hidden',t!=='config');document.getElementById('tb-l').classList.toggle('act',t==='listas');document.getElementById('tb-c').classList.toggle('act',t==='config');}
function fmtBRL(n){return 'R$ '+(parseFloat(n)||0).toFixed(2).replace('.',',');}
function renderBoss(){
  let ti=0,tb=0,tg=0;
  LISTS.forEach(l=>{l.items.forEach((_,i)=>{ti++;const pd=(PURCHASE[l.id]||{})[i]||{};if(pd.bought)tb++;tg+=(parseFloat(pd.price)||0);});});
  document.getElementById('bs-listas').textContent=LISTS.length;document.getElementById('bs-itens').textContent=ti;document.getElementById('bs-comprados').textContent=tb;document.getElementById('bs-total').textContent=fmtBRL(tg);
  const cont=document.getElementById('boss-container');cont.innerHTML='';
  if(!LISTS.length){cont.innerHTML='<div class="no-lists"><div class="nl-ico">🛒</div><p>Aguardando listas dos funcionários...</p><p style="font-size:0.8rem;margin-top:6px;color:#bbc">Quando eles enviarem pelo app, aparece aqui automaticamente!</p></div>';return;}
  const gt=document.createElement('div');gt.className='grand-total-bar';gt.innerHTML='<span class="gt-label">💰 Total Gasto na Feira</span><span class="gt-value" id="grand-total">'+fmtBRL(tg)+'</span>';cont.appendChild(gt);
  [...LISTS].reverse().forEach(lista=>{
    const lp=PURCHASE[lista.id]||{};
    const bought=lista.items.filter((_,i)=>lp[i]&&lp[i].bought).length;
    const lt=lista.items.reduce((a,_,i)=>a+(parseFloat((lp[i]||{}).price)||0),0);
    const card=document.createElement('div');card.className='func-group-card';
    const hdr=document.createElement('div');hdr.className='fgc-header';hdr.innerHTML='<span class="fgc-name">👷 '+lista.funcionario+'</span><span class="fgc-meta">📅 '+lista.data+' '+lista.hora+' · '+lista.items.length+' itens · '+fmtBRL(lt)+'</span>';card.appendChild(hdr);
    const body=document.createElement('div');body.className='fgc-body';
    const tbar=document.createElement('div');tbar.className='totals-bar';tbar.innerHTML='<div class="tb-item"><div class="tb-num">'+lista.items.length+'</div><div class="tb-label">Itens</div></div><div class="tb-div"></div><div class="tb-item"><div class="tb-num" id="bought-'+lista.id+'">'+bought+'</div><div class="tb-label">Comprados</div></div><div class="tb-div"></div><div class="tb-item"><div class="tb-num" id="listtotal-'+lista.id+'">'+fmtBRL(lt)+'</div><div class="tb-label">Total Lista</div></div>';body.appendChild(tbar);
    lista.items.forEach((it,idx)=>{
      const pd=lp[idx]||{bought:false,qty:'1',unit:'un',price:''};
      const prow=document.createElement('div');prow.className='pitem'+(pd.bought?' bought':'');
      const pchk=document.createElement('div');pchk.className='pitem-chk';pchk.textContent=pd.bought?'✓':'';
      const pinfo=document.createElement('div');pinfo.className='pitem-info';
      const stkB=it.stock?'<div class="pitem-stock-badge '+it.stock+'">'+(it.stock==='baixo'?'🔴 ESTOQUE BAIXO':it.stock==='medio'?'🟡 Estoque médio':'🟢 Estoque OK')+'</div>':'';
      pinfo.innerHTML='<div class="pitem-name">'+it.name+(it.code?' <span style="font-size:0.68rem;color:#a0b0d0">Cód.'+it.code+'</span>':'')+'</div>'+(it.obs?'<div class="pitem-obs">📝 '+it.obs+'</div>':'')+stkB;
      const pinputs=document.createElement('div');pinputs.className='pitem-inputs';
      const row2=document.createElement('div');row2.className='pitem-row2';
      const qtyIn=document.createElement('input');qtyIn.className='pitem-qty';qtyIn.type='number';qtyIn.min='0';qtyIn.step='0.1';qtyIn.value=pd.qty||'1';qtyIn.placeholder='Qtd';
      const unitSel=document.createElement('select');unitSel.className='pitem-unit';UNITS.forEach(u=>{const opt=document.createElement('option');opt.value=u;opt.textContent=u;if(u===(pd.unit||'un'))opt.selected=true;unitSel.appendChild(opt);});
      row2.appendChild(qtyIn);row2.appendChild(unitSel);
      const pw=document.createElement('div');pw.className='pitem-price-wrap';const sym=document.createElement('span');sym.className='price-symbol';sym.textContent='R$';const priceIn=document.createElement('input');priceIn.className='pitem-price';priceIn.type='number';priceIn.min='0';priceIn.step='0.01';priceIn.value=pd.price||'';priceIn.placeholder='0,00';pw.appendChild(sym);pw.appendChild(priceIn);pinputs.appendChild(row2);pinputs.appendChild(pw);
      prow.appendChild(pchk);prow.appendChild(pinfo);prow.appendChild(pinputs);
      [pchk,pinfo].forEach(el=>el.addEventListener('click',e=>{e.stopPropagation();toggleBought(lista.id,idx,prow,pchk,lista.items.length);}));
      [qtyIn,unitSel,priceIn].forEach(el=>el.addEventListener('change',e=>{e.stopPropagation();savePurchaseData(lista.id,idx,qtyIn.value,unitSel.value,priceIn.value);updateListTotals(lista.id,lista.items.length);}));
      pinputs.addEventListener('click',e=>e.stopPropagation());
      body.appendChild(prow);
    });
    const zapBtn=document.createElement('button');zapBtn.className='boss-btn-zap';zapBtn.innerHTML='<svg class="wa" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg> Enviar resumo de '+lista.funcionario+' via WhatsApp';
    zapBtn.addEventListener('click',()=>bossZapUm(lista.id));body.appendChild(zapBtn);card.appendChild(body);cont.appendChild(card);
  });
}
async function toggleBought(lid,idx,prow,pchk,count){const lp=PURCHASE[lid]||{};const pd=lp[idx]||{bought:false,qty:'1',unit:'un',price:''};pd.bought=!pd.bought;if(!PURCHASE[lid])PURCHASE[lid]={};PURCHASE[lid][idx]=pd;prow.classList.toggle('bought',pd.bought);pchk.textContent=pd.bought?'✓':'';updateListTotals(lid,count);try{await api('POST','/api/purchase',{lid,idx,data:pd});}catch{}}
async function savePurchaseData(lid,idx,qty,unit,price){if(!PURCHASE[lid])PURCHASE[lid]={};if(!PURCHASE[lid][idx])PURCHASE[lid][idx]={bought:false};PURCHASE[lid][idx].qty=qty;PURCHASE[lid][idx].unit=unit;PURCHASE[lid][idx].price=price;try{await api('POST','/api/purchase',{lid,idx,data:PURCHASE[lid][idx]});}catch{}}
function updateListTotals(lid,count){const lp=PURCHASE[lid]||{};let b=0,t=0;for(let i=0;i<count;i++){if(lp[i]&&lp[i].bought)b++;t+=(parseFloat((lp[i]||{}).price)||0);}const bEl=document.getElementById('bought-'+lid);if(bEl)bEl.textContent=b;const tEl=document.getElementById('listtotal-'+lid);if(tEl)tEl.textContent=fmtBRL(t);let g=0;LISTS.forEach(l=>l.items.forEach((_,i)=>g+=(parseFloat(((PURCHASE[l.id]||{})[i]||{}).price)||0)));const gt=document.getElementById('grand-total');if(gt)gt.textContent=fmtBRL(g);let tb2=0,tg2=0;LISTS.forEach(l=>l.items.forEach((_,i)=>{const pd=(PURCHASE[l.id]||{})[i]||{};if(pd.bought)tb2++;tg2+=(parseFloat(pd.price)||0);}));document.getElementById('bs-comprados').textContent=tb2;document.getElementById('bs-total').textContent=fmtBRL(tg2);}
function bossZapUm(lid){const lista=LISTS.find(l=>l.id===lid);if(!lista)return;const lp=PURCHASE[lid]||{};let t=0;let msg='🛒 *COMPRAS – '+lista.funcionario+'* ('+lista.data+')\n\n';lista.items.forEach((it,i)=>{const pd=lp[i]||{};const qty=pd.qty?pd.qty+' '+(pd.unit||'un'):'';const pr=pd.price?'R$ '+parseFloat(pd.price).toFixed(2).replace('.',','):'';const cod=it.code?'['+it.code+'] ':'';msg+=(pd.bought?'✅':'⬜')+' '+cod+it.name+(qty?' · '+qty:'')+(pr?' · '+pr:'')+'\n';if(it.obs)msg+='   📝 '+it.obs+'\n';t+=(parseFloat(pd.price)||0);});msg+='\n💰 *TOTAL: '+fmtBRL(t)+'*';window.open('https://wa.me/?text='+encodeURIComponent(msg),'_blank');}
function bossZapTudo(){if(!LISTS.length){toast('⚠️ Sem listas!');return;}let g=0;let msg='🛒 *RESUMO – Comercial MiniPreço*\n📅 '+new Date().toLocaleDateString('pt-BR')+'\n\n';LISTS.forEach(lista=>{const lp=PURCHASE[lista.id]||{};let lt=0;msg+='━━━━━━━━━━━━━━\n👷 *'+lista.funcionario+'* ('+lista.data+')\n';lista.items.forEach((it,i)=>{const pd=lp[i]||{};const qty=pd.qty?pd.qty+' '+(pd.unit||'un'):'';const pr=pd.price?'R$ '+parseFloat(pd.price).toFixed(2).replace('.',','):'';msg+=(pd.bought?'✅':'⬜')+' '+it.name+(qty?' · '+qty:'')+(pr?' · '+pr:'')+'\n';lt+=(parseFloat(pd.price)||0);});g+=lt;msg+='💰 Subtotal: '+fmtBRL(lt)+'\n\n';});msg+='━━━━━━━━━━━━━━\n💰 *TOTAL GERAL: '+fmtBRL(g)+'*';window.open('https://wa.me/?text='+encodeURIComponent(msg),'_blank');}
async function trocarSenha(tipo){if(tipo==='func'){const np=document.getElementById('np-func').value;if(!np||np.length<4){toast('⚠️ Mínimo 4 caracteres!','err');return;}const r=await api('POST','/api/password',{role:'func',newPass:np});if(r.ok){document.getElementById('np-func').value='';toast('✅ Senha alterada!','ok');}else toast('❌ Erro','err');}else{const cp=document.getElementById('cp-boss').value;const np=document.getElementById('np-boss').value;if(!np||np.length<4){toast('⚠️ Mínimo 4 caracteres!','err');return;}const r=await api('POST','/api/password',{role:'boss',currentPass:cp,newPass:np});if(r.ok){document.getElementById('cp-boss').value='';document.getElementById('np-boss').value='';toast('✅ Senha alterada!','ok');}else toast('❌ '+r.msg,'err');}}
async function limparTudo(){if(!confirm('Apagar TODAS as listas?'))return;await api('DELETE','/api/lists');LISTS=[];PURCHASE={};renderBoss();toast('🗑️ Tudo limpo!');}
document.addEventListener('DOMContentLoaded',function(){document.getElementById('btn-login').addEventListener('click',doLogin);document.getElementById('btn-toggle-edit').addEventListener('click',()=>setEditMode(!editMode));document.getElementById('btn-save-inline').addEventListener('click',saveCatalogFromView);document.getElementById('btn-add-group').addEventListener('click',addNewGroup);document.getElementById('btn-enviar').addEventListener('click',funcEnviar);document.getElementById('btn-reset').addEventListener('click',funcReset);document.getElementById('btn-zap-tudo').addEventListener('click',bossZapTudo);});
</script>
</body>
</html>`;
