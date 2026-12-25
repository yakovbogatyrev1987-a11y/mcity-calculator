/* В проверенной адресной книге звёздочкой помечены экраны в холлах. */
const SCREEN_PLACEMENT_PHOTOS = [
  {kind:"lift", label:"Экран в лифте", src:"assets/screen-lift-barhat.jpg", illustration:true},
  {kind:"hall", label:"Экран в холле жилого дома", src:"assets/screen-hall-portrait.jpg", illustration:true},
  {kind:"business", label:"Экран в бизнес-центре", src:"assets/screen-business-portrait-v2.jpg", illustration:true}
];

const screenIsHall = address => /\*\s*$/.test(String(address));

function screenPlacementPhotos(rows) {
  const kinds = new Set();
  rows.forEach(row => {
    if (/^(БЦ |Комбо: БЦ )/.test(row.name)) { kinds.add("business"); return; }
    const addresses = typeof ADDR !== "undefined" ? ADDR.screens[row.name] : null;
    if (!addresses?.length) kinds.add("lift");
    else addresses.forEach(address => kinds.add(screenIsHall(address[0]) ? "hall" : "lift"));
  });
  return SCREEN_PLACEMENT_PHOTOS.filter(photo => kinds.has(photo.kind));
}

function screenPlacementLabel(rows) {
  const kinds = new Set(screenPlacementPhotos(rows).map(photo => photo.kind));
  if (kinds.has("business")) return kinds.size > 1 ? "в жилых домах и бизнес-центрах" : "в бизнес-центрах";
  return kinds.has("hall") ? (kinds.has("lift") ? "в лифтах и холлах" : "в холлах жилых домов") : "в лифтах";
}

function screenAddressLabel(address) {
  return String(address).replace(/\*\s*$/, "") + (screenIsHall(address) ? "* · экран в холле" : "");
}
