/* stayfinder frontend. Sample data is used until the Flask API is connected (see API section). */

const PROPERTIES = [
  {id:1, name:"Green Nest PG", type:"PG", area:"Salt Lake", price:7500, sharing:2, gender:"Female", amenities:["Wi-Fi","AC","Food","Laundry","Hot & cold water"], lat:22.5867, lng:88.4171, station:0.8, airport:9.5, road:0.2},
  {id:2, name:"Scholars' PG", type:"PG", area:"Jadavpur", price:5500, sharing:3, gender:"Male", amenities:["Wi-Fi","Kitchen","Washing machine"], lat:22.4960, lng:88.3714, station:0.5, airport:15, road:0.3},
  {id:3, name:"Maa Annapurna Mess", type:"Mess", area:"Jadavpur", price:3200, sharing:2, gender:"Male", amenities:["Food","Kitchen","Hot & cold water"], lat:22.4985, lng:88.3680, station:0.7, airport:15.5, road:0.1},
  {id:4, name:"Sunrise Girls Mess", type:"Mess", area:"Dum Dum", price:3800, sharing:1, gender:"Female", amenities:["Food","Wi-Fi","Laundry"], lat:22.6270, lng:88.4230, station:0.4, airport:3.2, road:0.2},
  {id:5, name:"Riverside PG", type:"PG", area:"Howrah", price:4800, sharing:4, gender:"Male", amenities:["Wi-Fi","Washing machine","Hot & cold water"], lat:22.5850, lng:88.3420, station:0.6, airport:14, road:0.4},
  {id:6, name:"2 BHK, Lake View", type:"Rent", area:"Salt Lake", price:18000, sharing:0, gender:"Any", amenities:["Kitchen","AC","Wi-Fi","Washing machine"], sqft:900, lat:22.5800, lng:88.4150, station:1.1, airport:9, road:0.3},
  {id:7, name:"1 BHK near Metro", type:"Rent", area:"Dum Dum", price:9500, sharing:0, gender:"Any", amenities:["Kitchen","Hot & cold water"], sqft:520, lat:22.6200, lng:88.4090, station:0.3, airport:3.8, road:0.2},
  {id:8, name:"3 BHK Family Flat", type:"Buy", area:"Barasat", price:58, sharing:0, gender:"Any", amenities:["Kitchen","Hot & cold water"], sqft:1250, lat:22.7240, lng:88.4800, station:1.5, airport:10, road:0.5},
  {id:9, name:"2 BHK Apartment", type:"Buy", area:"Kalyani", price:36, sharing:0, gender:"Any", amenities:["Kitchen","Wi-Fi"], sqft:880, lat:22.9750, lng:88.4340, station:1.2, airport:38, road:0.6},
  {id:10, name:"Campus Edge PG", type:"PG", area:"Kalyani", price:4200, sharing:2, gender:"Male", amenities:["Wi-Fi","Food","Laundry"], lat:22.9780, lng:88.4400, station:0.9, airport:39, road:0.3}
];

const POIS = [
  {name:"Salt Lake Sector V Metro", lat:22.5700, lng:88.4330},
  {name:"Jadavpur Station", lat:22.4950, lng:88.3700},
  {name:"Dum Dum Metro", lat:22.6040, lng:88.3930},
  {name:"Howrah Station", lat:22.5835, lng:88.3427},
  {name:"Kolkata Airport (NSCBI)", lat:22.6547, lng:88.4467, airport:true}
];

const state = {type:"PG", results:[], compare:[]};
const $ = id => document.getElementById(id);
const fmt = p => p.type === "Buy" ? `₹${p.price} lakh` : `₹${p.price.toLocaleString("en-IN")}`;
const unit = p => p.type === "Buy" ? "" : " / month";

/* ---------- API (connect Flask here) ---------- */
// When your Flask routes exist, set API_BASE = "" and these calls will be used.
const API_BASE = null; // e.g. "" for same-origin Flask, or "http://127.0.0.1:5000"
async function api(path, body){
  if(API_BASE === null) throw new Error("offline");
  const r = await fetch(API_BASE + path, {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(body)});
  if(!r.ok) throw new Error("API error");
  return r.json();
}

/* ---------- helpers ---------- */
function toast(msg){
  const t = $("toast"); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.id); toast.id = setTimeout(() => t.hidden = true, 3000);
}
function setErr(inputId, errId, msg){
  const el = $(inputId), er = $(errId);
  if(er) er.textContent = msg || "";
  if(el) el.classList.toggle("invalid", !!msg);
  return !msg;
}

/* ---------- navigation ---------- */
$("menuBtn").onclick = () => {
  const open = $("nav").classList.toggle("open");
  $("menuBtn").setAttribute("aria-expanded", open);
};
$("nav").addEventListener("click", () => $("nav").classList.remove("open"));

/* ---------- search form ---------- */
const needsPerson = () => state.type === "PG" || state.type === "Mess";

$("typeTabs").addEventListener("click", e => {
  const b = e.target.closest(".tab"); if(!b) return;
  document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
  b.classList.add("active");
  state.type = b.dataset.type;
  $("personBox").style.display = needsPerson() ? "grid" : "none";
  $("budget").placeholder = state.type === "Buy" ? "e.g. 60 (lakh)" : "e.g. 8000";
});

$("search").addEventListener("submit", e => {
  e.preventDefault();
  let ok = setErr("location", "err-location", $("location").value ? "" : "Choose an area to search.");
  if(needsPerson()){
    const age = Number($("age").value);
    ok = setErr("age", "err-age", age >= 16 && age <= 80 ? "" : "Enter an age between 16 and 80.") && ok;
    ok = setErr("gender", "err-gender", $("gender").value ? "" : "Select your gender.") && ok;
  }
  if(!ok) return;
  runSearch();
  $("results").scrollIntoView();
});

function runSearch(){
  const loc = $("location").value, budget = Number($("budget").value) || Infinity;
  const sharing = Number($("sharing").value) || 0, gender = $("gender").value;
  const want = [...document.querySelectorAll("#amenityBox input:checked")].map(c => c.value);

  state.results = PROPERTIES.filter(p =>
    p.type === state.type && p.area === loc && p.price <= budget &&
    want.every(a => p.amenities.includes(a)) &&
    (!needsPerson() || (p.gender === "Any" || p.gender === gender)) &&
    (!sharing || (sharing === 4 ? p.sharing >= 4 : p.sharing === sharing))
  );
  state.compare = [];
  render();
}

/* ---------- listings ---------- */
$("sort").onchange = render;

function render(){
  const s = $("sort").value, list = [...state.results];
  if(s === "price-asc") list.sort((a,b) => a.price - b.price);
  if(s === "price-desc") list.sort((a,b) => b.price - a.price);
  if(s === "station") list.sort((a,b) => a.station - b.station);

  $("count").textContent = list.length ? `(${list.length} found)` : "";
  $("cards").innerHTML = list.length ? list.map(p => `
    <article class="card">
      <div class="top"><h3>${p.name}</h3><span class="badge">${p.type}</span></div>
      <div class="price">${fmt(p)}<small>${unit(p)}</small></div>
      <div class="meta">${p.area} · ${p.station} km to station${p.sharing ? " · " + (p.sharing >= 4 ? "4+" : p.sharing) + " sharing" : ""}${p.sqft ? " · " + p.sqft + " sq ft" : ""}</div>
      <div class="tags">${p.amenities.map(a => `<span>${a}</span>`).join("")}</div>
      <div class="row">
        <label class="chk"><input type="checkbox" data-cmp="${p.id}" ${state.compare.includes(p.id) ? "checked" : ""}> Compare</label>
        <button class="btn ghost" data-view="${p.id}">View details</button>
      </div>
    </article>`).join("")
    : `<div class="empty">No properties match yet. Try a higher budget or remove a facility.</div>`;

  drawMap(list);
  drawCompare();
}

$("cards").addEventListener("click", e => {
  const v = e.target.dataset.view; if(v) openModal(Number(v));
});
$("cards").addEventListener("change", e => {
  const id = Number(e.target.dataset.cmp); if(!id) return;
  const p = PROPERTIES.find(x => x.id === id);
  if(e.target.checked){
    const first = PROPERTIES.find(x => x.id === state.compare[0]);
    if(state.compare.length >= 4){ e.target.checked = false; return toast("You can compare up to 4 listings."); }
    if(first && (first.type === "Buy") !== (p.type === "Buy")){ e.target.checked = false; return toast("Compare buying prices only with other buying prices."); }
    state.compare.push(id);
  } else state.compare = state.compare.filter(x => x !== id);
  drawCompare();
});

/* ---------- modal ---------- */
let openId = null;
function openModal(id){
  const p = PROPERTIES.find(x => x.id === id); openId = id;
  $("mTitle").textContent = p.name;
  $("mBody").innerHTML = `<p><strong>${fmt(p)}</strong>${unit(p)} · ${p.area}</p>
    <p class="meta">Station ${p.station} km · Airport ${p.airport} km · Main road ${p.road} km</p>
    <div class="tags">${p.amenities.map(a => `<span>${a}</span>`).join("")}</div>`;
  $("modal").hidden = false; $("m-name").focus();
}
const closeModal = () => $("modal").hidden = true;
$("closeModal").onclick = closeModal;
$("modal").addEventListener("click", e => { if(e.target.id === "modal") closeModal(); });
document.addEventListener("keydown", e => { if(e.key === "Escape") closeModal(); });

$("modalForm").addEventListener("submit", async e => {
  e.preventDefault();
  const name = $("m-name").value.trim(), phone = $("m-phone").value.trim();
  if(!name) return setErr("m-name", "err-modal", "Enter your name.");
  if(!/^[6-9]\d{9}$/.test(phone)) return setErr("m-phone", "err-modal", "Enter a valid 10-digit mobile number.");
  setErr("m-name", "err-modal", "");
  try { await api("/api/enquiry", {property_id:openId, name, phone}); } catch(_) {}
  closeModal(); e.target.reset(); toast("Request sent. The owner will call you back.");
});

/* ---------- map (Leaflet) ---------- */
const map = L.map("map").setView([22.60, 88.40], 10);
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {attribution:"© OpenStreetMap contributors"}).addTo(map);
const propLayer = L.layerGroup().addTo(map);
POIS.forEach(p => L.circleMarker([p.lat, p.lng], {radius:7, color:"#1b4fd8", fillOpacity:.9}).addTo(map).bindTooltip(p.name));

function drawMap(list){
  propLayer.clearLayers();
  const key = $("poiSelect").value, label = {station:"station", airport:"airport", road:"main road"}[key];
  list.forEach(p => L.marker([p.lat, p.lng]).addTo(propLayer)
    .bindPopup(`<strong>${p.name}</strong><br>${fmt(p)}${unit(p)}<br>${p[key]} km to ${label}`));
  if(list.length) map.fitBounds(list.map(p => [p.lat, p.lng]), {padding:[40,40], maxZoom:13});
}
$("poiSelect").onchange = () => drawMap(state.results);

/* ---------- charts (Chart.js) ---------- */
let cmpChart, areaChart;
const COLORS = ["#0f4c4a", "#f2b705", "#1b6e6b", "#b3261e"];

function drawCompare(){
  const items = state.compare.map(id => PROPERTIES.find(p => p.id === id));
  cmpChart && cmpChart.destroy();
  cmpChart = new Chart($("compareChart"), {
    type:"bar",
    data:{labels:items.map(p => p.name), datasets:[{label:items[0]?.type === "Buy" ? "Price (₹ lakh)" : "Price (₹ / month)", data:items.map(p => p.price), backgroundColor:COLORS}]},
    options:{maintainAspectRatio:false, plugins:{title:{display:true, text: items.length ? "Selected listings" : "Tick “Compare” on listings to see them here"}}}
  });
}
function drawArea(){
  const rent = PROPERTIES.filter(p => p.type !== "Buy"), areas = [...new Set(rent.map(p => p.area))];
  const avg = a => { const l = rent.filter(p => p.area === a); return Math.round(l.reduce((s,p) => s + p.price, 0) / l.length); };
  areaChart = new Chart($("areaChart"), {
    type:"bar",
    data:{labels:areas, datasets:[{label:"Average monthly price (₹)", data:areas.map(avg), backgroundColor:"#1b6e6b"}]},
    options:{maintainAspectRatio:false, plugins:{title:{display:true, text:"Average monthly price by area (PG, mess, rent)"}}}
  });
}
drawArea(); drawCompare();

/* ---------- price prediction ---------- */
// Simple fallback estimate so the page works before the ML model is connected.
function fallbackPredict(d){
  const areaRate = {"Salt Lake":1.35, "Jadavpur":1.1, "Dum Dum":1.0, "Howrah":0.9, "Barasat":0.8, "Kalyani":0.7}[d.area] || 1;
  const furn = {"Unfurnished":1, "Semi-furnished":1.1, "Furnished":1.25}[d.furnishing];
  const near = Math.max(0.8, 1.1 - d.distance * 0.05);
  if(d.type === "Flat (buy)") return Math.round(d.sqft * 4200 * areaRate * furn * near / 100000) ;   // lakh
  if(d.type === "Flat (rent)") return Math.round(d.sqft * 16 * areaRate * furn * near / 100) * 100 + d.bedrooms * 500;
  return Math.round((d.type === "PG" ? 5500 : 3500) * areaRate * furn * near / 100) * 100;
}

$("predictForm").addEventListener("submit", async e => {
  e.preventDefault();
  const d = {area:$("p-loc").value, type:$("p-type").value, sqft:Number($("p-sqft").value),
    bedrooms:Number($("p-bed").value), distance:Number($("p-dist").value), furnishing:$("p-furn").value};
  const isRoom = d.type === "PG" || d.type === "Mess";
  if(!d.area) return setErr("p-loc", "err-predict", "Choose an area.");
  if(!isRoom && !(d.sqft >= 50)) return setErr("p-sqft", "err-predict", "Enter the size in sq ft (at least 50).");
  setErr("p-loc", "err-predict", ""); setErr("p-sqft", "err-predict", "");

  let value, source = "estimate";
  try { value = (await api("/predict", d)).price; source = "ML model"; }
  catch(_) { value = fallbackPredict(d); }

  const buy = d.type === "Flat (buy)";
  const box = $("predictResult");
  box.hidden = false;
  box.innerHTML = `Estimated price<strong>${buy ? "₹" + value + " lakh" : "₹" + value.toLocaleString("en-IN") + " / month"}</strong>
    <small>Source: ${source}. Real listings may vary.</small>`;
});

/* ---------- contact form ---------- */
$("enquiryForm").addEventListener("submit", async e => {
  e.preventDefault();
  const name = $("e-name").value.trim(), phone = $("e-phone").value.trim(), msg = $("e-msg").value.trim();
  const er = "err-enquiry";
  if(!name || !msg) return setErr("e-name", er, "Enter your name and a message.");
  if(!/^[6-9]\d{9}$/.test(phone)) return setErr("e-phone", er, "Enter a valid 10-digit mobile number.");
  setErr("e-name", er, "");
  try { await api("/api/enquiry", {name, phone, message:msg}); } catch(_) {}
  e.target.reset(); toast("Thanks. We will reply soon.");
});

/* ---------- start ---------- */
$("personBox").style.display = "grid";