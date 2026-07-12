/* ============ DARLING SHOW — logique partagée (Firestore) ============ */

const DEFAULT_CONFIG = {
  maxSlots: 50,
  dateStatus: "avenir",
  eventDate: "",
  eventTime: "",
  prizeTitle: "PRIME 7",
  prizeDesc: "Compte VANTOM · Niveau 73 · UID 3379160944 · Grade Héroïque · 609 jours d'ancienneté",
  prizeNextText: "À partir de l'édition 2, la récompense sera : PRIME 5 ou 6",
  rulesText: [
    "Battle Royale Solo classique. Chaque joueur participe individuellement, aucune équipe officielle n'est formée par l'organisation.",
    "Le tournoi est ouvert à tous, sans compétence particulière requise.",
    "Le camping est autorisé. Chaque joueur est libre d'adopter la stratégie de son choix.",
    "Les alliances temporaires entre joueurs pendant la partie sont autorisées.",
    "L'utilisation de hacks, mods, scripts ou tout logiciel tiers donnant un avantage déloyal est strictement interdite. Toute triche entraîne une disqualification immédiate, sans remboursement.",
    "Les joueurs utilisant un émulateur PC pour jouer sont interdits de participation. Le tournoi est réservé aux joueurs sur mobile.",
    "L'utilisation de panels de tir personnalisés ou configurations non officielles donnant un avantage technique déloyal est interdite.",
    "Chaque joueur est encouragé à jouer stratégiquement : gestion des zones, du loot, des affrontements.",
    "Seul le Booyah (la victoire) compte pour désigner le vainqueur. En cas d'annulation de la partie, le joueur ayant réalisé le plus grand nombre d'éliminations (kills) sera désigné vainqueur."
  ]
};

/* ---------- CONFIG ---------- */
async function getConfig(){
  const ref = db.collection("config").doc("main");
  const snap = await ref.get();
  if(!snap.exists){
    await ref.set(DEFAULT_CONFIG);
    return { ...DEFAULT_CONFIG };
  }
  return { ...DEFAULT_CONFIG, ...snap.data() };
}

async function setConfigField(field, value){
  await db.collection("config").doc("main").set({ [field]: value }, { merge: true });
}

async function setRulesText(text){
  const lines = text.split("\n").map(l => l.trim()).filter(l => l.length > 0);
  await setConfigField("rulesText", lines);
}

/* ---------- REGISTRATIONS ---------- */
async function getRegistrationsCount(){
  const snap = await db.collection("registrations").get();
  return snap.size;
}

async function getRegistrations(){
  const snap = await db.collection("registrations").orderBy("ts", "asc").get();
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

async function addRegistration({ nom, prenom, playerId, phone }){
  const cfg = await getConfig();
  const existing = await db.collection("registrations")
    .where("playerId", "==", playerId).get();
  if(!existing.empty){
    throw new Error("DUPLICATE");
  }
  const countSnap = await db.collection("registrations").get();
  if(countSnap.size >= cfg.maxSlots){
    throw new Error("FULL");
  }

  let code = genCode();
  let codeTaken = true;
  while(codeTaken){
    const codeSnap = await db.collection("registrations").where("code","==",code).get();
    codeTaken = !codeSnap.empty;
    if(codeTaken) code = genCode();
  }

  await db.collection("registrations").add({
    code, nom, prenom, playerId, phone,
    ts: firebase.firestore.FieldValue.serverTimestamp()
  });
  return code;
}

async function removeRegistration(id){
  await db.collection("registrations").doc(id).delete();
}

function genCode(){
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for(let i=0;i<8;i++) out += chars[Math.floor(Math.random()*chars.length)];
  return out;
}

/* ---------- REWARD IMAGES ---------- */
async function getRewardImages(){
  const snap = await db.collection("rewardImages").orderBy("ts", "asc").get();
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

async function addRewardImageDoc(item){
  await db.collection("rewardImages").add({
    ...item,
    ts: firebase.firestore.FieldValue.serverTimestamp()
  });
}

async function removeRewardImageDoc(id){
  await db.collection("rewardImages").doc(id).delete();
}

/* ---------- RESULTS ---------- */
async function getResults(){
  const snap = await db.collection("results").orderBy("ts", "asc").get();
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

async function addResultDoc({ title, text, images }){
  await db.collection("results").add({
    title, text, images: images || [],
    ts: firebase.firestore.FieldValue.serverTimestamp()
  });
}

async function removeResultDoc(id){
  await db.collection("results").doc(id).delete();
}

/* ---------- NAV ---------- */
function renderNav(current){
  const links = [
    { href: "index.html", label: "Accueil" },
    { href: "recompense.html", label: "Récompense" },
    { href: "inscription.html", label: "Inscription" },
    { href: "reglement.html", label: "Règlement" },
  ];
  const nav = document.getElementById("main-nav");
  if(!nav) return;
  nav.innerHTML = links.map(l =>
    `<a href="${l.href}" class="${current===l.href?'active':''}">${l.label}</a>`
  ).join("");
}

/* ---------- COUNTDOWN ---------- */
function startCountdown(el, cfg){
  if(cfg.dateStatus !== "fixed" || !cfg.eventDate){
    el.innerHTML = '<p class="note" style="text-align:center;">Date à venir — le décompte démarrera dès qu\'elle sera fixée.</p>';
    return;
  }
  const target = new Date(cfg.eventDate + "T" + (cfg.eventTime || "00:00") + ":00");
  function tick(){
    const diff = target.getTime() - Date.now();
    if(diff <= 0){
      el.innerHTML = '<p class="note" style="text-align:center;">Le tournoi a commencé ou est terminé !</p>';
      clearInterval(timer);
      return;
    }
    const d = Math.floor(diff/86400000);
    const h = Math.floor((diff%86400000)/3600000);
    const m = Math.floor((diff%3600000)/60000);
    const s = Math.floor((diff%60000)/1000);
    el.innerHTML = `
      <div class="countdown">
        <div class="box"><div class="n">${d}</div><div class="u">Jours</div></div>
        <div class="box"><div class="n">${h}</div><div class="u">Heures</div></div>
        <div class="box"><div class="n">${m}</div><div class="u">Min</div></div>
        <div class="box"><div class="n">${s}</div><div class="u">Sec</div></div>
      </div>`;
  }
  tick();
  const timer = setInterval(tick, 1000);
}

/* ---------- ADMIN AUTH (Firebase Auth) ---------- */
function adminLogin(email, password){
  return auth.signInWithEmailAndPassword(email, password);
}
function adminLogout(){
  return auth.signOut();
}
function onAdminAuthChange(cb){
  auth.onAuthStateChanged(cb);
}

/* ---------- FILE -> COMPRESSED DATA URL ---------- */
function resizeImageFile(file, maxWidth = 1000, quality = 0.75){
  return new Promise((resolve, reject) => {
    const img = new Image();
    const reader = new FileReader();
    reader.onload = (e) => {
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function fileToDataURL(file){
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
