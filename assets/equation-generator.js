/* Equation generator for the "Balancing Equations" tool.
   EquationGenerator.make("medium" | "hard", n) -> n fresh problems:
     [ { left:[...], right:[...], coef:[...] }, ... ]
   Formulas are built from real ions with charges that balance (e.g. Al + SO4 ->
   Al2(SO4)3). The coefficients are SOLVED here (integer null-space), never typed
   by hand, so every answer key is correct. Only equations with exactly one
   lowest-terms solution are used.

   Needs StudyEngine.parseFormula (loaded from study-engine.js first).
   Medium = like the circled worksheet examples: up to 4 compounds, no
   parentheses, coefficients up to 12. Hard = polyatomic ions / parentheses,
   double replacement, 5-compound reactions, big combustions. The 21 original
   worksheet equations are mixed into the pools. */

window.EquationGenerator = (function(){
  "use strict";

  // ---------- small helpers ----------
  var SUBS = "₀₁₂₃₄₅₆₇₈₉";
  function sub(n){ return n===1 ? "" : String(n).split("").map(function(d){ return SUBS.charAt(+d); }).join(""); }
  function rnd(n){ return Math.floor(Math.random()*n); }
  function pick(a){ return a[rnd(a.length)]; }
  function shuffle(a){ var r=a.slice(); for(var i=r.length-1;i>0;i--){ var j=rnd(i+1); var t=r[i]; r[i]=r[j]; r[j]=t; } return r; }
  function gcd(a,b){ return b===0 ? Math.abs(a) : gcd(b, a%b); }
  function parse(f){ return window.StudyEngine.parseFormula(f); }

  // ---------- exact integer solver ----------
  // Returns the smallest positive whole-number coefficients, or null if there
  // isn't exactly one solution.
  function frac(n,d){ if(d<0){ n=-n; d=-d; } var g=gcd(n,d)||1; return [n/g, d/g]; }
  function fsub(a,b){ return frac(a[0]*b[1]-b[0]*a[1], a[1]*b[1]); }
  function fmul(a,b){ return frac(a[0]*b[0], a[1]*b[1]); }
  function fdiv(a,b){ return frac(a[0]*b[1], a[1]*b[0]); }
  function solve(left, right){
    var comps = left.concat(right), n = comps.length, nL = left.length;
    var parsed = comps.map(parse), els = [];
    parsed.forEach(function(p){ for(var k in p) if(els.indexOf(k)===-1) els.push(k); });
    var M = els.map(function(e){ return parsed.map(function(p,j){ return frac((p[e]||0)*(j<nL?1:-1), 1); }); });
    var pivotCols = [], row = 0;
    for(var col=0; col<n && row<M.length; col++){
      var pr=-1; for(var r=row;r<M.length;r++){ if(M[r][col][0]!==0){ pr=r; break; } }
      if(pr===-1) continue;
      var t=M[row]; M[row]=M[pr]; M[pr]=t;
      var pv=M[row][col]; M[row]=M[row].map(function(x){ return fdiv(x,pv); });
      for(var r2=0;r2<M.length;r2++){
        if(r2!==row && M[r2][col][0]!==0){
          var f=M[r2][col]; M[r2]=M[r2].map(function(x,c){ return fsub(x, fmul(f, M[row][c])); });
        }
      }
      pivotCols.push(col); row++;
    }
    var free=[]; for(var c=0;c<n;c++) if(pivotCols.indexOf(c)===-1) free.push(c);
    if(free.length!==1) return null;
    var x = new Array(n); x[free[0]] = frac(1,1);
    pivotCols.forEach(function(pc,i){ var v=M[i][free[0]]; x[pc] = frac(-v[0], v[1]); });
    var lcm=1; x.forEach(function(v){ lcm = lcm*v[1]/gcd(lcm, v[1]); });
    var ints = x.map(function(v){ return v[0]*(lcm/v[1]); });
    var g = ints.reduce(function(a,b){ return gcd(a,b); }, 0);
    ints = ints.map(function(v){ return v/g; });
    if(ints.some(function(v){ return v<=0 || v!==Math.floor(v); })) return null;
    return ints;
  }

  // ---------- ions & formulas ----------
  var CATIONS = {
    Li:{s:"Li",c:1}, Na:{s:"Na",c:1}, K:{s:"K",c:1}, Ag:{s:"Ag",c:1},
    Mg:{s:"Mg",c:2}, Ca:{s:"Ca",c:2}, Ba:{s:"Ba",c:2}, Zn:{s:"Zn",c:2}, Pb:{s:"Pb",c:2}, Cu:{s:"Cu",c:2},
    Fe:{s:"Fe",c:3}, Al:{s:"Al",c:3}, NH4:{s:"NH₄",c:1,poly:true}
  };
  var AN = {
    F:{s:"F",c:1}, Cl:{s:"Cl",c:1}, Br:{s:"Br",c:1}, I:{s:"I",c:1}, O:{s:"O",c:2},
    OH:{s:"OH",c:1,poly:true}, NO3:{s:"NO₃",c:1,poly:true}, SO4:{s:"SO₄",c:2,poly:true},
    CO3:{s:"CO₃",c:2,poly:true}, PO4:{s:"PO₄",c:3,poly:true},
    HCO3:{s:"HCO₃",c:1,poly:true}, ClO3:{s:"ClO₃",c:1,poly:true}
  };
  function ionic(cat, an){
    var g = gcd(cat.c, an.c), nc = an.c/g, na = cat.c/g;
    function part(ion,n){ if(n===1) return ion.s; return ion.poly ? "("+ion.s+")"+sub(n) : ion.s+sub(n); }
    return part(cat,nc) + part(an,na);
  }
  function acid(an){ return "H" + sub(an.c) + an.s; }               // HCl, H2SO4, H3PO4
  var DIATOMIC = { F:"F₂", Cl:"Cl₂", Br:"Br₂", I:"I₂", O:"O₂" };

  // Activity series (most reactive first) for single replacement.
  var ACTIVITY = ["Li","K","Ba","Ca","Na","Mg","Al","Zn","Fe","Pb","Cu","Ag"];
  var ABOVE_H  = ["Li","K","Ba","Ca","Na","Mg","Al","Zn","Fe","Pb"];
  var HALOGENS = ["F","Cl","Br","I"];                                // most reactive first

  // ---------- families: each returns { left, right } or null ----------
  var MEDIUM = [
    { name:"metal + O2", w:2, gen:function(){
        var m=pick(["Li","Na","K","Mg","Ca","Ba","Al","Zn","Fe","Cu","Pb"]);
        return { left:[m,"O₂"], right:[ionic(CATIONS[m],AN.O)] }; } },
    { name:"metal + halogen", w:2, gen:function(){
        var m=pick(["Li","Na","K","Mg","Ca","Ba","Al","Zn","Fe"]), x=pick(HALOGENS);
        return { left:[m,DIATOMIC[x]], right:[ionic(CATIONS[m],AN[x])] }; } },
    { name:"nonmetal synthesis", w:1, gen:function(){
        var o=pick([ [["P","O₂"],["P₂O₅"]], [["S₈","O₂"],["SO₃"]], [["N₂","O₂"],["N₂O₅"]],
                     [["N₂","O₂"],["NO₂"]], [["H₂","O₂"],["H₂O"]], [["N₂","H₂"],["NH₃"]],
                     [["C","O₂"],["CO"]], [["H₂","N₂"],["N₂H₄"]], [["P","Cl₂"],["PCl₃"]] ]);
        return { left:o[0], right:o[1] }; } },
    { name:"decomposition of a binary compound", w:2, gen:function(){
        var m=pick(["Ag","Li","Na","K","Mg","Ca","Ba","Zn","Al"]), x=pick(["O","F","Cl","Br","I"]);
        return { left:[ionic(CATIONS[m],AN[x])], right:[m, DIATOMIC[x]] }; } },
    { name:"decomposition (chlorate / peroxide / water)", w:1, gen:function(){
        var o=pick([ [["KClO₃"],["KCl","O₂"]], [["NaClO₃"],["NaCl","O₂"]], [["LiClO₃"],["LiCl","O₂"]],
                     [["H₂O₂"],["H₂O","O₂"]], [["H₂O"],["H₂","O₂"]] ]);
        return { left:o[0], right:o[1] }; } },
    { name:"halogen single replacement", w:2, gen:function(){
        var i=rnd(3), j=i+1+rnd(3-i); var x=HALOGENS[i], y=HALOGENS[j];     // x more reactive than y
        var m=pick(["Li","Na","K","Mg","Ca","Ba","Al","Zn"]);
        return { left:[DIATOMIC[x], ionic(CATIONS[m],AN[y])], right:[ionic(CATIONS[m],AN[x]), DIATOMIC[y]] }; } },
    { name:"metal + metal halide", w:2, gen:function(){
        var i=rnd(ACTIVITY.length-1), j=i+1+rnd(ACTIVITY.length-1-i); var a=ACTIVITY[i], b=ACTIVITY[j];
        var x=pick(["Cl","Br","F"]);
        return { left:[a, ionic(CATIONS[b],AN[x])], right:[ionic(CATIONS[a],AN[x]), b] }; } },
    { name:"metal + HCl", w:2, gen:function(){
        var m=pick(ABOVE_H);
        return { left:[m,"HCl"], right:[ionic(CATIONS[m],AN.Cl),"H₂"] }; } },
    { name:"small combustion", w:3, gen:function(){
        var f=pick(["CH₄","C₂H₆","C₃H₈","C₂H₄","C₂H₂","C₃H₆","C₅H₁₂"]);
        return { left:[f,"O₂"], right:["CO₂","H₂O"] }; } }
  ];

  function swapPair(a,b){ return Math.random()<0.5 ? [a,b] : [b,a]; }
  var HARD = [
    { name:"double replacement", w:4, gen:function(){
        var cs=shuffle(Object.keys(CATIONS)).slice(0,2), as=shuffle(["F","Cl","Br","I","OH","NO3","SO4","PO4"]).slice(0,2);
        var A=CATIONS[cs[0]], B=CATIONS[cs[1]], X=AN[as[0]], Y=AN[as[1]];
        return { left:[ionic(A,X), ionic(B,Y)], right:[ionic(A,Y), ionic(B,X)] }; } },
    { name:"neutralization", w:3, gen:function(){
        var m=pick(["Li","Na","K","Mg","Ca","Ba","Zn","Pb","Fe","Al"]), an=pick(["Cl","Br","NO3","SO4","PO4"]);
        var right=swapPair(ionic(CATIONS[m],AN[an]), "H₂O");
        return { left:[ionic(CATIONS[m],AN.OH), acid(AN[an])], right:right }; } },
    { name:"carbonate + acid", w:3, gen:function(){
        var an=pick(["Cl","Br","NO3","SO4"]), bi=Math.random()<0.4;
        var m = bi ? pick(["Na","K","Ca","Mg","Ba"]) : pick(["Na","K","Li","Ca","Mg","Ba","Zn","Pb"]);
        var carb = ionic(CATIONS[m], bi?AN.HCO3:AN.CO3);
        return { left:[acid(AN[an]), carb], right:[ionic(CATIONS[m],AN[an]), "H₂O", "CO₂"] }; } },
    { name:"large combustion", w:3, gen:function(){
        var f=pick(["C₄H₁₀","C₆H₆","C₆H₁₄","C₇H₁₆","C₈H₁₈","C₉H₂₀",
                    "CH₃OH","C₂H₅OH","C₃H₇OH","C₆H₁₂O₆"]);
        return { left:[f,"O₂"], right:["CO₂","H₂O"] }; } },
    { name:"metal + acid (polyatomic)", w:2, gen:function(){
        var m=pick(["Li","Na","K","Mg","Ca","Ba","Zn","Al","Fe"]), an=pick(["SO4","PO4","NO3"]);
        return { left:[m, acid(AN[an])], right:[ionic(CATIONS[m],AN[an]),"H₂"] }; } },
    { name:"metal + salt (polyatomic)", w:2, gen:function(){
        var i=rnd(ACTIVITY.length-1), j=i+1+rnd(ACTIVITY.length-1-i); var a=ACTIVITY[i], b=ACTIVITY[j];
        var an=pick(["NO3","SO4"]);
        return { left:[a, ionic(CATIONS[b],AN[an])], right:[ionic(CATIONS[a],AN[an]), b] }; } },
    { name:"decomposition (polyatomic)", w:2, gen:function(){
        var t=rnd(3);
        if(t===0){ var m=pick(["Mg","Ca","Ba","Zn","Al"]); return { left:[ionic(CATIONS[m],AN.ClO3)], right:[ionic(CATIONS[m],AN.Cl),"O₂"] }; }
        if(t===1){ var h=pick(["Mg","Ca","Zn","Pb","Fe","Al"]); return { left:[ionic(CATIONS[h],AN.OH)], right:[ionic(CATIONS[h],AN.O),"H₂O"] }; }
        var c=pick(["Mg","Ca","Zn","Pb","Al","Fe"]); return { left:[ionic(CATIONS[c],AN.CO3)], right:[ionic(CATIONS[c],AN.O),"CO₂"] }; } }
  ];

  // ---------- the 21 original worksheet equations (+ a few extras) ----------
  // coef is checked against the solver in tests; MgBr2 corrects the sheet's "MgBr".
  var SHEET_MEDIUM = [
    { left:["N₂","H₂"], right:["NH₃"], coef:[1,3,2] },
    { left:["KClO₃"], right:["KCl","O₂"], coef:[2,2,3] },
    { left:["NaCl","F₂"], right:["NaF","Cl₂"], coef:[2,1,2,1] },
    { left:["H₂","O₂"], right:["H₂O"], coef:[2,1,2] },
    { left:["C₃H₈","O₂"], right:["CO₂","H₂O"], coef:[1,5,3,4] },
    { left:["P","O₂"], right:["P₂O₅"], coef:[4,5,2] },
    { left:["Ag₂O"], right:["Ag","O₂"], coef:[2,4,1] },
    { left:["S₈","O₂"], right:["SO₃"], coef:[1,12,8] },
    { left:["K","MgBr₂"], right:["KBr","Mg"], coef:[2,1,2,1], changed:true, orig:"K + MgBr → KBr + Mg  (1, 1, 1, 1)" },
    { left:["H₂O","O₂"], right:["H₂O₂"], coef:[2,1,2] }
  ];
  var SHEET_HARD = [
    { left:["Pb(OH)₂","HCl"], right:["H₂O","PbCl₂"], coef:[1,2,2,1] },
    { left:["AlBr₃","K₂SO₄"], right:["KBr","Al₂(SO₄)₃"], coef:[2,3,6,1] },
    { left:["CH₄","O₂"], right:["CO₂","H₂O"], coef:[1,2,1,2] },
    { left:["C₈H₁₈","O₂"], right:["CO₂","H₂O"], coef:[2,25,16,18] },
    { left:["FeCl₃","NaOH"], right:["Fe(OH)₃","NaCl"], coef:[1,3,1,3] },
    { left:["Na","H₂O"], right:["NaOH","H₂"], coef:[2,2,2,1] },
    { left:["CO₂","H₂O"], right:["C₆H₁₂O₆","O₂"], coef:[6,6,1,6] },
    { left:["HCl","CaCO₃"], right:["CaCl₂","H₂O","CO₂"], coef:[2,1,1,1,1] },
    { left:["HNO₃","NaHCO₃"], right:["NaNO₃","H₂O","CO₂"], coef:[1,1,1,1,1] },
    { left:["NaBr","CaF₂"], right:["NaF","CaBr₂"], coef:[2,1,2,1] },
    { left:["H₂SO₄","NaNO₂"], right:["HNO₂","Na₂SO₄"], coef:[1,2,2,1] },
    // extras in the same spirit
    { left:["Fe₂O₃","CO"], right:["Fe","CO₂"], coef:[1,3,2,3] },
    { left:["Fe","H₂O"], right:["Fe₃O₄","H₂"], coef:[3,4,1,4] },
    { left:["Al","Fe₂O₃"], right:["Al₂O₃","Fe"], coef:[2,1,1,2] },
    { left:["NH₃","O₂"], right:["NO","H₂O"], coef:[4,5,4,6] },
    { left:["(NH₄)₂CO₃"], right:["NH₃","H₂O","CO₂"], coef:[1,2,1,1] }
  ];
  var SHEET_FAMILY = function(list){ return { name:"worksheet", w:2, sheet:list }; };
  MEDIUM.push(SHEET_FAMILY(SHEET_MEDIUM));
  HARD.push(SHEET_FAMILY(SHEET_HARD));

  // ---------- level rules ----------
  function keyOf(eq){ return eq.left.join(" + ") + " → " + eq.right.join(" + "); }
  function allOnes(c){ return c.every(function(v){ return v===1; }); }
  function hasParen(eq){ return eq.left.concat(eq.right).some(function(f){ return f.indexOf("(")!==-1; }); }
  function passes(level, eq){
    var n=eq.left.length+eq.right.length, mx=Math.max.apply(null, eq.coef);
    if(allOnes(eq.coef)) return false;
    if(level==="medium") return n<=4 && !hasParen(eq) && mx<=12;
    return mx<=30;
  }
  // Atoms must balance (independent check of the solver).
  function balanced(eq){
    var nL=eq.left.length, tot={};
    eq.left.forEach(function(f,i){ var p=parse(f); for(var k in p) tot[k]=(tot[k]||0)+p[k]*eq.coef[i]; });
    eq.right.forEach(function(f,i){ var p=parse(f); for(var k in p) tot[k]=(tot[k]||0)-p[k]*eq.coef[nL+i]; });
    return Object.keys(tot).every(function(k){ return tot[k]===0; });
  }

  // ---------- public: make a round ----------
  var recent = { medium:[], hard:[] };
  function candidate(level, fam, avoid){
    if(fam.sheet){
      var s = pick(fam.sheet), eq = { left:s.left.slice(), right:s.right.slice(), coef:s.coef.slice() };
      if(s.changed){ eq.changed=true; eq.orig=s.orig; }
      return eq;
    }
    var g = fam.gen(); if(!g) return null;
    var coef = solve(g.left, g.right); if(!coef) return null;
    var eq2 = { left:g.left, right:g.right, coef:coef };
    return (passes(level, eq2) && balanced(eq2)) ? eq2 : null;
  }
  function make(level, n){
    level = (level==="hard") ? "hard" : "medium";
    n = n || 10;
    var fams = (level==="hard") ? HARD : MEDIUM;
    var out = [], used = {}, famCount = {}, tries = 0;
    while(out.length < n && tries < 2000){
      tries++;
      // weighted pick among families used fewer than 2 times this round
      var open = fams.filter(function(f){ return (famCount[f.name]||0) < 2; });
      if(!open.length) open = fams;
      var total = open.reduce(function(a,f){ return a+f.w; }, 0), r = Math.random()*total, fam = open[0];
      for(var i=0;i<open.length;i++){ r -= open[i].w; if(r<=0){ fam=open[i]; break; } }
      var eq = candidate(level, fam);
      if(!eq) continue;
      var k = keyOf(eq);
      if(used[k]) continue;
      if(recent[level].indexOf(k)!==-1 && tries < 400) continue;     // avoid repeating recent rounds
      used[k] = true; famCount[fam.name] = (famCount[fam.name]||0)+1; out.push(eq);
    }
    out.forEach(function(e){ recent[level].push(keyOf(e)); });
    while(recent[level].length > 60) recent[level].shift();
    return shuffle(out);
  }

  return { make:make, solve:solve, _families:{ medium:MEDIUM, hard:HARD }, _sheet:{ medium:SHEET_MEDIUM, hard:SHEET_HARD }, _passes:passes, _balanced:balanced };
})();
