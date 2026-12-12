/* Codes postaux du Mali
   Site sans serveur : une page, des adresses en #/..., les données dans data/codes-postaux-mali.js
   Pour ajouter ou remplacer une région : il suffit de changer le fichier de données, les pages se font seules. */
(function () {
  "use strict";

  var vue = document.getElementById("vue");
  var champ = document.getElementById("q");
  var D = window.CODES_POSTAUX_MALI || null;
  var tout = [];

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function norme(s) {
    return String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  }
  function nb(n) { return n.toLocaleString("fr-FR"); }
  function pluriel(n, un, plusieurs) { return nb(n) + " " + (n > 1 ? plusieurs : un); }
  function lien(h, t) { return '<a href="' + h + '">' + t + "</a>"; }
  function timbre(code) {
    return code ? '<span class="timbre">' + code + '</span>' : '<span class="timbre vide">sans code</span>';
  }
  // « Commune 1 » à Bamako reste « Commune 1 », sinon « Commune de X »
  function nomK(K) { return /^commune\b/i.test(K.nom) ? K.nom : "Commune de " + K.nom; }
  function codeDe(K, L) { return L && "code" in L ? L.code : K.code; }

  function ariane(parts) {
    var h = '<nav class="ariane" aria-label="Vous êtes ici">' + lien("#/", "Mali");
    parts.forEach(function (p) {
      h += '<span class="sep" aria-hidden="true">›</span>' + (p[1] ? lien(p[1], esc(p[0])) : esc(p[0]));
    });
    return h + "</nav>";
  }
  function montrer(html, titre) {
    vue.innerHTML = html;
    document.title = (titre ? titre + " - " : "") + "Codes postaux du Mali";
    window.scrollTo(0, 0);
  }

  /* ---------- préparation ---------- */
  function indexer() {
    D.regions.forEach(function (R, i) {
      R.id = String(i); R.nbLoc = 0; R.nbCom = 0;
      R.cercles.forEach(function (C, j) {
        C.id = i + "." + j; C.region = R; C.nbLoc = 0;
        R.nbCom += C.communes.length;
        C.communes.forEach(function (K, k) {
          K.id = C.id + "." + k; K.cercle = C;
          var chemin = R.bamako ? R.nom : "Cercle de " + C.nom + ", " + R.nom;
          tout.push({ nom: nomK(K), code: K.code || "", k: norme(K.nom), h: "#/k/" + K.id, chemin: chemin, commune: true });
          K.localites.forEach(function (L, n) {
            tout.push({ nom: L.nom, code: codeDe(K, L) || "", k: norme(L.nom), h: "#/k/" + K.id + "/" + n, chemin: nomK(K) + ", " + chemin });
          });
          C.nbLoc += K.localites.length;
        });
        R.nbLoc += C.nbLoc;
      });
    });
  }
  function trouver(id) {
    var p = String(id || "").split(".").map(Number), R = D.regions[p[0]];
    if (!R) return {};
    var C = p.length > 1 ? R.cercles[p[1]] : null;
    var K = C && p.length > 2 ? C.communes[p[2]] : null;
    return { R: R, C: C, K: K };
  }

  if (D) { indexer(); setTimeout(route, 0); }
  else montrer("<h1>Les données ne se sont pas chargées</h1><p>Le fichier data/codes-postaux-mali.js est absent du dossier.</p>");

  function cadre(h, titre, gauche, droite, classe) {
    return '<li><a class="cadre' + (classe ? " " + classe : "") + '" href="' + h + '"><span class="titre">' + titre + '</span>' +
      '<span class="bas"><span>' + gauche + '</span><span>' + droite + '</span></span></a></li>';
  }

  /* ---------- pages ---------- */
  function accueil() {
    var nbK = 0, nbL = 0, nbC = 0;
    D.regions.forEach(function (R) { nbK += R.nbCom; nbL += R.nbLoc; if (!R.bamako) nbC += R.cercles.length; });
    var h = '<div class="tete"><h1>Trouver un code postal au Mali</h1>' +
      '<p class="chiffres"><span><b>' + nb(nbK) + '</b> communes</span><span><b>' + nb(nbL) + '</b> villages, fractions et quartiers</span><span>un code postal par commune</span></p></div>' +
      '<ul class="grille">';
    D.regions.forEach(function (R) {
      h += cadre("#/r/" + R.id, esc(R.nom), R.bamako ? pluriel(R.nbCom, "commune", "communes") : pluriel(R.cercles.length, "cercle", "cercles"),
        pluriel(R.nbLoc, "localité", "localités"), R.bamako ? "bamako" : "");
    });
    montrer(h + "</ul>");
  }

  function pageRegion(id) {
    var t = trouver(id), R = t.R;
    if (!R || t.C) return introuvable();
    if (R.bamako) return pageCercle(R.id + ".0", true);
    var h = ariane([[R.nom]]) + '<div class="tete"><h1>' + esc(R.nom) + '</h1>' +
      '<p class="chiffres"><span>' + pluriel(R.cercles.length, "cercle", "cercles") + '</span><span>' + pluriel(R.nbCom, "commune", "communes") +
      '</span><span>' + pluriel(R.nbLoc, "localité", "localités") + '</span></p></div><ul class="grille">';
    R.cercles.forEach(function (C) {
      h += cadre("#/c/" + C.id, "Cercle de " + esc(C.nom), pluriel(C.communes.length, "commune", "communes"), pluriel(C.nbLoc, "localité", "localités"));
    });
    montrer(h + "</ul>", R.nom);
  }

  function pageCercle(id, bamako) {
    var t = trouver(id), C = t.C, R = t.R;
    if (!C || t.K) return introuvable();
    var titre = R.bamako ? R.nom : "Cercle de " + C.nom;
    var h = ariane(R.bamako ? [[R.nom]] : [[R.nom, "#/r/" + R.id], [titre]]) +
      '<div class="tete"><h1>' + esc(titre) + '</h1>' +
      '<p class="chiffres"><span>' + pluriel(C.communes.length, "commune", "communes") + '</span><span>' + pluriel(C.nbLoc, "localité", "localités") + '</span></p></div>' +
      '<ul class="grille' + (C.communes.length > 20 ? ' dense' : '') + '">';
    C.communes.forEach(function (K) {
      h += cadre("#/k/" + K.id, esc(K.nom), timbre(K.code), pluriel(K.localites.length, "localité", "localités"));
    });
    montrer(h + "</ul>", titre);
  }

  function pageCommune(id, n) {
    var t = trouver(id), K = t.K, C = t.C, R = t.R;
    if (!K) return introuvable();
    var ici = n !== undefined ? K.localites[Number(n)] : null;
    var parts = R.bamako ? [[R.nom, "#/r/" + R.id]] : [[R.nom, "#/r/" + R.id], ["Cercle de " + C.nom, "#/c/" + C.id]];
    parts.push(ici ? [nomK(K), "#/k/" + K.id] : [nomK(K)]);
    if (ici) parts.push([ici.nom]);
    var code = codeDe(K, ici);
    var notes = [];
    if (K.note) notes.push(K.note);
    if (!K.code) notes.push("Le fichier source ne donne pas de code postal pour cette commune.");
    else if (ici && !code) notes.push("Le fichier source ne donne pas de code postal pour " + ici.nom + ".");
    var h = ariane(parts) +
      '<div class="tete"><h1>' + esc(ici ? ici.nom : nomK(K)) + '</h1>' +
      '<p class="chiffres">' + (ici ? '<span>' + esc(nomK(K)) + '</span>' : "") +
      (R.bamako ? "" : '<span>Cercle de ' + esc(C.nom) + '</span>') + '<span>' + esc(R.nom) + '</span></p></div>' +
      '<div class="grand-timbre">' + timbre(code) +
      (code ? '<button class="copier" type="button">Copier le code postal ' + code + '</button>' : "") +
      '<span>' + (ici ? "Code postal de " + esc(ici.nom) : "Code postal de toutes les localités de la commune") + '</span></div>' +
      '<p class="aide" id="copie-etat" role="status"></p>' +
      (notes.length ? '<div class="a-savoir"><b>À savoir</b><ul>' + notes.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>" : "") +
      '<h2>Les ' + pluriel(K.localites.length, "localité", "localités") + ' de la ' + esc(nomK(K).charAt(0).toLowerCase() + nomK(K).slice(1)) + '</h2><ul class="grille serree">';
    K.localites.forEach(function (L, i) {
      var c = codeDe(K, L);
      h += '<li><a class="cadre' + (L === ici ? ' ici" aria-current="page' : '') + '" href="#/k/' + K.id + "/" + i + '"><span class="titre">' + esc(L.nom) + '</span>' +
        (c !== K.code ? timbre(c) : "") + '</a></li>';
    });
    montrer(h + "</ul>", ici ? ici.nom : nomK(K));
    if (code) activerCopie(code);
  }

  function activerCopie(c) {
    var bouton = vue.querySelector(".copier"), retour;
    bouton.addEventListener("click", function () {
      var etat = document.getElementById("copie-etat");
      function reussi() {
        clearTimeout(retour);
        bouton.classList.add("copie");
        bouton.textContent = "Code postal " + c + " copié";
        etat.textContent = "";
        setTimeout(function () { bouton.classList.remove("copie"); }, 50);
        retour = setTimeout(function () { bouton.textContent = "Copier le code postal " + c; }, 5050);
      }
      function rate() { etat.textContent = "La copie n'a pas marché : sélectionnez le code à la main."; }
      var t = document.createElement("textarea"); t.value = c; t.setAttribute("readonly", "");
      t.style.position = "fixed"; t.style.opacity = "0"; document.body.appendChild(t); t.select();
      var ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(t);
      if (ok) reussi();
      else if (navigator.clipboard) navigator.clipboard.writeText(c).then(reussi, rate);
      else rate();
    });
  }

  function pageSource() {
    var cor = (D.corrections || []).map(function (x) { return "<li>« " + esc(x[0]) + " » est affiché « " + esc(x[1]) + " »</li>"; }).join("");
    montrer(ariane([["Source"]]) +
      '<div class="texte"><h1>D\'où viennent ces codes</h1>' +
      '<p>Les codes postaux ont été relevés sur le site ' + lien("https://www.codepostalmonde.com/mali/", "codepostalmonde.com") +
      ', puis enregistrés et classés par Mahamadou Issiaka MAIGA. Ce n\'est pas une publication officielle de l\'Office National des Postes (ONP).</p>' +
      '<h2>Comment lire un code</h2><ul>' +
      '<li>Toutes les localités d\'une même commune ont le même code postal à 5 chiffres.</li>' +
      '<li>Le premier chiffre indique la région : 1 Kayes, 2 Koulikoro, 3 Sikasso, 4 Ségou, 5 Mopti, 6 Tombouctou, 7 Gao, 8 Kidal, 9 Bamako.</li>' +
      '<li>La répartition suit l\'ancien découpage administratif, d\'avant la réorganisation de 2023. Un village peut donc se trouver ici dans une région ou un cercle qui a changé depuis.</li></ul>' +
      '<h2>Ce qui a été fait sur le fichier</h2><ul>' +
      '<li>Les noms sont écrits exactement comme dans le fichier source.</li>' +
      (cor ? '<li>Seule exception : dans quelques noms, le code avait été collé au nom par erreur de saisie. Le code reste dans sa colonne, et le nom est affiché sans lui :<ul>' + cor + '</ul></li>' : "") +
      '<li>Quand le fichier ne donne pas de code, le site l\'indique (« sans code ») et n\'en invente aucun.</li></ul>' +
      '<h2>Signaler une erreur</h2><p>Écrivez à ' + lien("mailto:gwokmt2q@duck.com", "gwokmt2q@duck.com") + ' en donnant le nom de la localité et sa commune.</p></div>', "Source");
  }

  function pageTelecharger() {
    montrer(ariane([["Télécharger"]]) +
      '<div class="texte"><h1>Télécharger les codes postaux</h1><table><thead><tr><th>Fichier</th><th>Pour qui</th></tr></thead><tbody>' +
      '<tr><td>' + lien("data/codes-postaux-mali.csv", "codes-postaux-mali.csv") + '</td><td>À ouvrir dans Excel ou LibreOffice : une ligne par localité, avec son code postal, sa commune, son cercle et sa région.</td></tr>' +
      '<tr><td>' + lien("data/codes-postaux-mali.json", "codes-postaux-mali.json") + '</td><td>Pour les développeurs : l\'arbre région › cercle › commune › localité.</td></tr>' +
      '</tbody></table></div>', "Télécharger");
  }

  function introuvable() {
    montrer('<h1>Cette page n\'existe pas</h1><p>' + lien("#/", "Revenir à la liste des régions") + ' ou utilisez la recherche.</p>');
  }

  /* ---------- recherche ---------- */
  function chercher(q) {
    var k = norme(q);
    if (!k) return route();
    var estCode = /^[0-9]+$/.test(k);
    var debut = [], dedans = [];
    tout.forEach(function (e) {
      if (estCode) { if (e.commune && e.code.indexOf(k) === 0) debut.push(e); }
      else if (e.k.indexOf(k) === 0) debut.push(e);
      else if (k.length > 2 && e.k.indexOf(k) > 0) dedans.push(e);
    });
    var res = debut.concat(dedans), max = 60;
    var h = '<h1 class="resultat-titre">' + (res.length ? pluriel(res.length, "résultat", "résultats") + ' pour « ' + esc(q) + ' »' : 'Aucun résultat pour « ' + esc(q) + ' »') + '</h1>';
    if (!res.length) h += '<p>Essayez une partie du nom seulement, ou les premiers chiffres du code postal.</p>';
    else {
      h += '<ul class="liste">';
      res.slice(0, max).forEach(function (e) {
        h += '<li><a href="' + e.h + '"><span class="nom">' + esc(e.nom) + '<span class="chemin">' + esc(e.chemin) + '</span></span>' + timbre(e.code) + '</a></li>';
      });
      h += '</ul>';
      if (res.length > max) h += '<p class="aide">Seuls les ' + max + ' premiers résultats sont affichés : ajoutez des lettres pour préciser.</p>';
    }
    vue.innerHTML = h;
  }
  var minuteur;
  champ.addEventListener("input", function () {
    clearTimeout(minuteur);
    minuteur = setTimeout(function () { if (D) chercher(champ.value); }, 150);
  });

  /* ---------- adresses ---------- */
  function route() {
    if (!D) return;
    var m = location.hash.replace(/^#\/?/, "").split("/");
    switch (m[0]) {
      case "": accueil(); break;
      case "r": pageRegion(m[1]); break;
      case "c": pageCercle(m[1]); break;
      case "k": pageCommune(m[1], m[2]); break;
      case "source": pageSource(); break;
      case "telecharger": pageTelecharger(); break;
      default: introuvable();
    }
  }
  window.addEventListener("hashchange", function () { champ.value = ""; route(); vue.focus({ preventScroll: true }); });

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("sw.js").then(function () {
      var e = document.getElementById("etat-hors-ligne");
      if (e) e.textContent = "Ce site reste disponible sans connexion après votre première visite.";
    }).catch(function () {});
  }
})();
