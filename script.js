const $ = (id) => document.getElementById(id);

function money(n){
  if(!isFinite(n)) return "$0.00";
  return n.toLocaleString(undefined,{style:"currency",currency:"USD"});
}
function pct(n){
  if(!isFinite(n)) return "0.0%";
  return `${n.toFixed(1)}%`;
}
function getNum(id){
  const v = parseFloat($(id).value);
  return isFinite(v) ? v : 0;
}

function setState(boxId, badgeId, noteId, state, badgeText, noteText){
  const box = $(boxId);
  box.classList.remove("good","bad","neutral");
  box.classList.add(state);
  $(badgeId).textContent = badgeText;
  $(noteId).textContent = noteText || "";
}

function calcPack(){
  const retail = getNum("retailPack");
  const wholesale = getNum("wholesalePack");
  const tax = getNum("taxPack");
  const packsPerDay = getNum("packsPerDay");
  const threshold = getNum("threshold");

  const profitPerPack = retail - (wholesale + tax);
  const margin = retail > 0 ? (profitPerPack / retail) * 100 : 0;
  const dailyProfit = profitPerPack * packsPerDay;
  const weeklyProfit = dailyProfit * 7;

  $("profitPerPack").textContent = money(profitPerPack);
  $("marginPct").textContent = pct(margin);
  $("dailyProfit").textContent = money(dailyProfit);
  $("weeklyProfit").textContent = money(weeklyProfit);

  const profitable = profitPerPack > 0;
  const meetsMargin = margin >= threshold;

  if (retail === 0 && wholesale === 0 && tax === 0 && packsPerDay === 0){
    setState("resultPack","badgePack","notePack","neutral","Pack → Enter numbers","");
  } else if (profitable && meetsMargin){
    setState("resultPack","badgePack","notePack","good","✅ PACK OK (Green)",`Profit/pack is positive and margin ≥ ${threshold.toFixed(1)}%.`);
  } else {
    const reason = !profitable ? "You’re losing money per pack." : `Margin is below ${threshold.toFixed(1)}%.`;
    setState("resultPack","badgePack","notePack","bad","🚫 PACK NOT OK (Red)",reason);
  }

  return { profitPerPack, dailyProfit, weeklyProfit, margin };
}

function calcCarton(){
  const retailC = getNum("retailCarton");
  const wholesaleC = getNum("wholesaleCarton");
  const taxC = getNum("taxCarton");
  const cartonsPerDay = getNum("cartonsPerDay");

  // Assume 10 packs per carton
  const packsPerCarton = 10;

  const profitPerCarton = retailC - (wholesaleC + taxC);
  const profitPerPackEq = profitPerCarton / packsPerCarton;
  const dailyProfit = profitPerCarton * cartonsPerDay;
  const weeklyProfit = dailyProfit * 7;

  $("profitPerCarton").textContent = money(profitPerCarton);
  $("profitPerPackFromCarton").textContent = money(profitPerPackEq);
  $("dailyProfitCarton").textContent = money(dailyProfit);
  $("weeklyProfitCarton").textContent = money(weeklyProfit);

  const isBlank = (retailC===0 && wholesaleC===0 && taxC===0 && cartonsPerDay===0);

  if (isBlank){
    setState("resultCarton","badgeCarton","noteCarton","neutral","Carton → Optional","Fill carton fields to compare cartons vs packs.");
    return null;
  }

  if (profitPerCarton > 0){
    setState("resultCarton","badgeCarton","noteCarton","good","✅ CARTON PROFITABLE", "Carton profit is positive.");
  } else {
    setState("resultCarton","badgeCarton","noteCarton","bad","🚫 CARTON LOSING", "You’re losing money per carton.");
  }

  return { profitPerCarton, profitPerPackEq, dailyProfit, weeklyProfit };
}

function compare(pack, carton){
  const box = $("compareBox");
  if(!carton){
    box.textContent = "Fill in carton fields to compare.";
    return;
  }

  // Compare profit per equivalent pack
  const diff = carton.profitPerPackEq - pack.profitPerPack;
  const better = diff > 0 ? "CARTON" : (diff < 0 ? "PACK" : "TIE");

  const lines = [];
  lines.push(`Profit per pack (packs): ${money(pack.profitPerPack)}`);
  lines.push(`Profit per equivalent pack (carton): ${money(carton.profitPerPackEq)}`);
  lines.push(`Winner: ${better}`);
  lines.push(`Difference: ${money(Math.abs(diff))} per pack equivalent`);

  // Extra: daily profit comparison if both have quantities
  lines.push("");
  lines.push(`Daily profit (packs): ${money(pack.dailyProfit)}`);
  lines.push(`Daily profit (cartons): ${money(carton.dailyProfit)}`);

  box.textContent = lines.join("\n");
}

function calculate(){
  const pack = calcPack();
  const carton = calcCarton();
  compare(pack, carton);
}

function resetAll(){
  ["retailPack","wholesalePack","taxPack","packsPerDay","retailCarton","wholesaleCarton","taxCarton","cartonsPerDay"].forEach(id => $(id).value = "");
  $("threshold").value = 10;
  calculate();
}

// Presets (GA cigarettes): $0.37 per pack of 20, $3.70 per carton of 10 packs
function useGAPackTax(){ $("taxPack").value = 0.37; calculate(); }
function useGACartonTax(){ $("taxCarton").value = 3.70; calculate(); }
function clearTax(){ $("taxPack").value = ""; $("taxCarton").value = ""; calculate(); }

$("calcBtn").addEventListener("click", calculate);
$("resetBtn").addEventListener("click", resetAll);
$("gaPackBtn").addEventListener("click", useGAPackTax);
$("gaCartonBtn").addEventListener("click", useGACartonTax);
$("clearTaxBtn").addEventListener("click", clearTax);

// Auto-calc while typing
["retailPack","wholesalePack","taxPack","packsPerDay","threshold","retailCarton","wholesaleCarton","taxCarton","cartonsPerDay"].forEach(id=>{
  $(id).addEventListener("input", calculate);
});

resetAll();
