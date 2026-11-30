const ALGERIA_WILAYAS = [
  { code: "01", key: "adrar", name: "Adrar" },
  { code: "02", key: "chlef", name: "Chlef" },
  { code: "03", key: "laghouat", name: "Laghouat" },
  { code: "04", key: "oum-el-bouaghi", name: "Oum El Bouaghi" },
  { code: "05", key: "batna", name: "Batna" },
  { code: "06", key: "bejaia", name: "Bejaia" },
  { code: "07", key: "biskra", name: "Biskra" },
  { code: "08", key: "bechar", name: "Bechar" },
  { code: "09", key: "blida", name: "Blida" },
  { code: "10", key: "bouira", name: "Bouira" },
  { code: "11", key: "tamanrasset", name: "Tamanrasset" },
  { code: "12", key: "tebessa", name: "Tebessa" },
  { code: "13", key: "tlemcen", name: "Tlemcen" },
  { code: "14", key: "tiaret", name: "Tiaret" },
  { code: "15", key: "tizi-ouzou", name: "Tizi Ouzou" },
  { code: "16", key: "algiers", name: "Algiers" },
  { code: "17", key: "djelfa", name: "Djelfa" },
  { code: "18", key: "jijel", name: "Jijel" },
  { code: "19", key: "setif", name: "Setif" },
  { code: "20", key: "saida", name: "Saida" },
  { code: "21", key: "skikda", name: "Skikda" },
  { code: "22", key: "sidi-bel-abbes", name: "Sidi Bel Abbes" },
  { code: "23", key: "annaba", name: "Annaba" },
  { code: "24", key: "guelma", name: "Guelma" },
  { code: "25", key: "constantine", name: "Constantine" },
  { code: "26", key: "medea", name: "Medea" },
  { code: "27", key: "mostaganem", name: "Mostaganem" },
  { code: "28", key: "msila", name: "M'Sila" },
  { code: "29", key: "mascara", name: "Mascara" },
  { code: "30", key: "ouargla", name: "Ouargla" },
  { code: "31", key: "oran", name: "Oran" },
  { code: "32", key: "el-bayadh", name: "El Bayadh" },
  { code: "33", key: "illizi", name: "Illizi" },
  { code: "34", key: "bordj-bou-arreridj", name: "Bordj Bou Arreridj" },
  { code: "35", key: "boumerdes", name: "Boumerdes" },
  { code: "36", key: "el-tarf", name: "El Tarf" },
  { code: "37", key: "tindouf", name: "Tindouf" },
  { code: "38", key: "tissemsilt", name: "Tissemsilt" },
  { code: "39", key: "el-oued", name: "El Oued" },
  { code: "40", key: "khenchela", name: "Khenchela" },
  { code: "41", key: "souk-ahras", name: "Souk Ahras" },
  { code: "42", key: "tipaza", name: "Tipaza" },
  { code: "43", key: "mila", name: "Mila" },
  { code: "44", key: "ain-defla", name: "Ain Defla" },
  { code: "45", key: "naama", name: "Naama" },
  { code: "46", key: "ain-temouchent", name: "Ain Temouchent" },
  { code: "47", key: "ghardaia", name: "Ghardaia" },
  { code: "48", key: "relizane", name: "Relizane" },
  { code: "49", key: "timimoun", name: "Timimoun" },
  { code: "50", key: "bordj-badji-mokhtar", name: "Bordj Badji Mokhtar" },
  { code: "51", key: "ouled-djellal", name: "Ouled Djellal" },
  { code: "52", key: "beni-abbes", name: "Beni Abbes" },
  { code: "53", key: "in-salah", name: "In Salah" },
  { code: "54", key: "in-guezzam", name: "In Guezzam" },
  { code: "55", key: "touggourt", name: "Touggourt" },
  { code: "56", key: "djanet", name: "Djanet" },
  { code: "57", key: "el-mghair", name: "El M'Ghair" },
  { code: "58", key: "el-meniaa", name: "El Meniaa" },
];

function populateWilayaSelect(selectEl, options = {}) {
  if (!selectEl) return;
  const { includeAll = false, useNameAsValue = false, selectedValue = "" } = options;

  selectEl.innerHTML = "";

  if (includeAll) {
    const allOpt = document.createElement("option");
    allOpt.value = "";
    allOpt.textContent = "All Wilayas";
    selectEl.appendChild(allOpt);
  }

  ALGERIA_WILAYAS.forEach((w) => {
    const opt = document.createElement("option");
    opt.value = useNameAsValue ? w.name : w.key;
    opt.textContent = `${w.code} - ${w.name}`;
    if (
      selectedValue &&
      (opt.value.toLowerCase() === selectedValue.toLowerCase() ||
        w.name.toLowerCase() === selectedValue.toLowerCase() ||
        w.key.toLowerCase() === selectedValue.toLowerCase())
    ) {
      opt.selected = true;
    }
    selectEl.appendChild(opt);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  const searchWilaya = document.querySelector("#wilaya");
  if (searchWilaya) {
    populateWilayaSelect(searchWilaya, { includeAll: true, useNameAsValue: false });
  }

  const profileWilaya = document.querySelector("#profile-wilaya");
  if (profileWilaya && profileWilaya.options.length === 0) {
    populateWilayaSelect(profileWilaya, { includeAll: false, useNameAsValue: true });
  }
});
