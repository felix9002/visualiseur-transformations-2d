// ---------- Calcul matriciel (logique métier) ----------
const I = () => [[1,0,0],[0,1,0],[0,0,1]];

// Produit A × B : l'ordre est essentiel pour composer les transformations.
function multiply(A, B) {
  return A.map((row, i) => B[0].map((_, j) =>
    row.reduce((sum, value, k) => sum + value * B[k][j], 0)
  ));
}

// Les points sont des vecteurs-colonnes homogènes [x, y, 1]ᵀ.
function transformPoint(M, point) {
  const v = [point.x, point.y, 1];
  const result = M.map(row => row.reduce((sum, value, j) => sum + value * v[j], 0));
  return { x: result[0] / result[2], y: result[1] / result[2] };
}

function makeMatrix(type, p) {
  switch (type) {
    case "scaleX": return [[p.k,0,0],[0,1,0],[0,0,1]];
    case "scaleY": return [[1,0,0],[0,p.k,0],[0,0,1]];
    case "translate": return [[1,0,p.a],[0,1,p.b],[0,0,1]];
    case "reflectX": return [[1,0,0],[0,-1,0],[0,0,1]];
    case "reflectY": return [[-1,0,0],[0,1,0],[0,0,1]];
    case "rotate90": return [[0,-1,0],[1,0,0],[0,0,1]];
    case "rotate180": return [[-1,0,0],[0,-1,0],[0,0,1]];
    case "rotate270": return [[0,1,0],[-1,0,0],[0,0,1]];
    case "homothety": return [[p.k,0,0],[0,p.k,0],[0,0,1]];
    default: throw new Error("Transformation inconnue.");
  }
}

const names = {
  scaleX: "Échelle horizontale", scaleY: "Échelle verticale",
  translate: "Translation", reflectX: "Symétrie axe X",
  reflectY: "Symétrie axe Y", rotate90: "Rotation 90°",
  rotate180: "Rotation 180°", rotate270: "Rotation 270°",
  homothety: "Homothétie"
};

// ---------- Interface et état de l'application ----------
const canvas = document.getElementById("plane");
const ctx = canvas.getContext("2d");
const pointsInput = document.getElementById("pointsInput");
const typeSelect = document.getElementById("transformType");
const parameters = document.getElementById("parameters");
const statusEl = document.getElementById("status");
const historyEl = document.getElementById("history");
const totalMatrixEl = document.getElementById("totalMatrix");

let original = [];
let current = [];
let total = I();
let history = [];

function readPoints() {
  const lines = pointsInput.value.trim().split(/\n+/);
  const pts = lines.map((line, index) => {
    const values = line.trim().split(/[;, ]+/).filter(Boolean).map(Number);
    if (values.length !== 2 || !values.every(Number.isFinite))
      throw new Error(`Ligne ${index + 1} invalide : utilise « x, y ».`);
    return { x: values[0], y: values[1] };
  });
  if (pts.length < 3) throw new Error("Il faut saisir au moins trois points.");
  return pts;
}

function loadPolygon(points) {
  original = points.map(p => ({...p}));
  current = points.map(p => ({...p}));
  total = I();
  history = [];
  updateHistory();
  draw();
}

function getParameters() {
  const type = typeSelect.value;
  const read = id => {
    const value = Number(document.getElementById(id).value);
    if (!Number.isFinite(value)) throw new Error("Tous les paramètres doivent être des nombres.");
    return value;
  };
  if (type === "translate") return { a: read("paramA"), b: read("paramB") };
  if (["scaleX", "scaleY", "homothety"].includes(type)) return { k: read("paramK") };
  return {};
}

function renderParameterFields() {
  const type = typeSelect.value;
  if (type === "translate") {
    parameters.innerHTML = `
      <label>Déplacement a (x)<input id="paramA" type="number" step="any" value="2"></label>
      <label>Déplacement b (y)<input id="paramB" type="number" step="any" value="1"></label>`;
  } else if (["scaleX", "scaleY", "homothety"].includes(type)) {
    parameters.innerHTML = `<label>Facteur k<input id="paramK" type="number" step="any" value="2"></label>`;
  } else {
    parameters.innerHTML = `<p class="hint" style="grid-column:1/-1">Cette transformation ne nécessite aucun paramètre.</p>`;
  }
}

function applyMatrix(M, description) {
  current = current.map(point => transformPoint(M, point));
  total = multiply(M, total); // T_n × ... × T_2 × T_1
  history.push({ description, matrix: M });
  updateHistory();
  draw();
  statusEl.textContent = `${description} appliquée.`;
}

function formatMatrix(M) {
  return M.map(row => `[ ${row.map(v => Number(v.toFixed(3)).toString().padStart(7)).join("  ")} ]`).join("\n");
}

function updateHistory() {
  historyEl.innerHTML = "";
  if (!history.length) {
    const li = document.createElement("li");
    li.textContent = "Aucune transformation appliquée.";
    historyEl.appendChild(li);
  } else {
    history.forEach((item, i) => {
      const li = document.createElement("li");
      li.textContent = `${i + 1}. ${item.description}`;
      historyEl.appendChild(li);
    });
  }
  totalMatrixEl.textContent = formatMatrix(total);
}

function draw() {
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const all = [...original, ...current];
  let minX = Math.min(-5, ...all.map(p => p.x));
  let maxX = Math.max(5, ...all.map(p => p.x));
  let minY = Math.min(-5, ...all.map(p => p.y));
  let maxY = Math.max(5, ...all.map(p => p.y));
  const spanX = Math.max(1, maxX - minX), spanY = Math.max(1, maxY - minY);
  const scale = Math.min((W - 100) / spanX, (H - 90) / spanY);
  const cx = W / 2 - ((minX + maxX) / 2) * scale;
  const cy = H / 2 + ((minY + maxY) / 2) * scale;
  const sx = x => cx + x * scale;
  const sy = y => cy - y * scale;

  // Grille et axes gradués.
  ctx.lineWidth = 1;
  ctx.font = "12px system-ui";
  const step = scale > 65 ? 1 : scale > 28 ? 2 : 5;
  for (let x = Math.ceil(minX / step) * step; x <= maxX; x += step) {
    ctx.strokeStyle = "#edf0f4"; ctx.beginPath(); ctx.moveTo(sx(x), 0); ctx.lineTo(sx(x), H); ctx.stroke();
    if (Math.abs(x) > 1e-8) { ctx.fillStyle = "#7a8798"; ctx.fillText(x, sx(x) + 3, Math.max(14, Math.min(H - 5, sy(0) + 16))); }
  }
  for (let y = Math.ceil(minY / step) * step; y <= maxY; y += step) {
    ctx.strokeStyle = "#edf0f4"; ctx.beginPath(); ctx.moveTo(0, sy(y)); ctx.lineTo(W, sy(y)); ctx.stroke();
    if (Math.abs(y) > 1e-8) { ctx.fillStyle = "#7a8798"; ctx.fillText(y, Math.max(3, Math.min(W - 25, sx(0) + 7)), sy(y) - 3); }
  }
  ctx.strokeStyle = "#566477"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, sy(0)); ctx.lineTo(W, sy(0)); ctx.moveTo(sx(0), 0); ctx.lineTo(sx(0), H); ctx.stroke();
  ctx.fillStyle = "#344256"; ctx.fillText("x", W - 18, sy(0) - 8); ctx.fillText("y", sx(0) + 9, 16);

  drawPolygon(original, "#8793a3", "#8793a322", "Original");
  drawPolygon(current, "#df762e", "#df762e35", "Transformé");

  function drawPolygon(points, stroke, fill, label) {
    if (!points.length) return;
    ctx.beginPath();
    points.forEach((p, i) => i ? ctx.lineTo(sx(p.x), sy(p.y)) : ctx.moveTo(sx(p.x), sy(p.y)));
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = 3; ctx.stroke();
    points.forEach((p, i) => {
      ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), 5, 0, Math.PI * 2);
      ctx.fillStyle = stroke; ctx.fill();
      ctx.fillStyle = "#253247"; ctx.font = "12px system-ui";
      ctx.fillText(`${label === "Original" ? "P" : "P'"}${i + 1}(${p.x.toFixed(1)}, ${p.y.toFixed(1)})`, sx(p.x) + 8, sy(p.y) - 9);
    });
  }
}

// ---------- Événements ----------
typeSelect.addEventListener("change", renderParameterFields);
document.getElementById("drawBtn").addEventListener("click", () => {
  try { loadPolygon(readPoints()); statusEl.textContent = "Polygone chargé. Historique réinitialisé."; }
  catch (e) { statusEl.textContent = e.message; }
});
document.getElementById("resetBtn").addEventListener("click", () => {
  current = original.map(p => ({...p})); total = I(); history = [];
  updateHistory(); draw(); statusEl.textContent = "Retour au polygone original.";
});
document.getElementById("applyBtn").addEventListener("click", () => {
  try {
    const type = typeSelect.value, M = makeMatrix(type, getParameters());
    applyMatrix(M, names[type] + (type === "translate" ? ` (${M[0][2]}, ${M[1][2]})` :
      ["scaleX","scaleY","homothety"].includes(type) ? ` (k = ${getParameters().k})` : ""));
  } catch (e) { statusEl.textContent = e.message; }
});
document.getElementById("clearHistoryBtn").addEventListener("click", () => {
  history = []; updateHistory(); statusEl.textContent = "Historique effacé ; la géométrie actuelle est conservée.";
});

function runDemo(points, operations, message) {
  pointsInput.value = points.map(p => `${p.x}, ${p.y}`).join("\n");
  loadPolygon(points);
  operations.forEach(op => applyMatrix(makeMatrix(op.type, op.params || {}), op.label));
  statusEl.textContent = message;
}
document.getElementById("triangleDemo").addEventListener("click", () => runDemo(
  [{x:-2,y:-1},{x:2,y:-1},{x:0,y:2}],
  [
    {type:"scaleX",params:{k:1.5},label:"Échelle horizontale (k = 1,5)"},
    {type:"rotate90",label:"Rotation 90° antihoraire"},
    {type:"translate",params:{a:2,b:1},label:"Translation (2, 1)"}
  ], "Démonstration : triangle avec trois transformations successives."
));
document.getElementById("quadDemo").addEventListener("click", () => runDemo(
  [{x:-2,y:-1},{x:2,y:-1},{x:2,y:1},{x:-2,y:1}],
  [
    {type:"homothety",params:{k:1.5},label:"Homothétie (k = 1,5)"},
    {type:"rotate180",label:"Rotation 180°"}
  ], "Démonstration : quadrilatère avec composition de deux transformations."
));
document.getElementById("translationRotationDemo").addEventListener("click", () => runDemo(
  [{x:-1,y:0},{x:1,y:0},{x:0,y:2}],
  [
    {type:"translate",params:{a:3,b:1},label:"Translation (3, 1)"},
    {type:"rotate90",label:"Rotation 90° après la translation"}
  ], "Démonstration : translation puis rotation ; la matrice totale vaut R × T."
));

renderParameterFields();
loadPolygon(readPoints());
