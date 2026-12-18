"use strict";

const $ = selector => document.querySelector(selector);
const all = selector => document.querySelectorAll(selector);
const { city, cakes, flavors, paused, notice } = bakery;
const brand = "Нужен тортик";
const photoURL = path => path.startsWith("photos/") ? path.split("/").map(encodeURIComponent).join("/") : path;
const hero = bakery.cover?.photo ? bakery.cover : cakes[0];
if (hero) {
  $(".cake").src = photoURL(hero.photo);
  $(".cake").alt = hero.description || hero.name || brand;
} else {
  $(".picture").hidden = true;
}
document.title = brand + " — домашние торты на заказ" + (city ? " · " + city : "");
all("[data-name]").forEach(el => el.textContent = brand);
all("[data-city]").forEach(el => {
  el.textContent = city;
  el.parentElement.hidden = !city;
});

const menu = $("#menu");
function toggleMenu(open) {
  $("#nav").classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
}
document.addEventListener("click", event => {
  toggleMenu(menu.contains(event.target) && !$("#nav").classList.contains("open"));
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && $("#nav").classList.contains("open")) {
    toggleMenu(false);
    menu.focus();
  }
});

const motion = $("#motion");
motion.onclick = () => {
  const paused = $(".hero").classList.toggle("paused");
  motion.title = paused ? "Включить фон" : "Остановить фон";
  motion.setAttribute("aria-label", motion.title);
  motion.querySelector("path").setAttribute("d", paused ? "M7 5v14l11-7Z" : "M8 6v12M16 6v12");
};

for (const modal of all("dialog")) {
  modal.querySelector(".close").onclick = () => modal.close();
  modal.addEventListener("click", event => {
    if (event.target !== modal) return;
    const rect = modal.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) modal.close();
  });
}

const gallery = $(".cards");
const detail = $("#detail");
const request = $("#request");
const form = $("#form");
const date = $("#date");

const handle = bakery.instagram?.trim().replace(/^@/, "");
const instagram = /^(?!.*\.\.)[\w][\w.]{0,29}$/.test(handle || "") && !handle.endsWith(".") ? handle : "";
const maxProfile = bakery.max?.trim() || "";
const max = /^https:\/\/max\.ru\/[a-z0-9_-][^\s]*$/i.test(maxProfile) ? maxProfile : "";
const available = Boolean(max || instagram);

function contactLink(url, label) {
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.className = "btn";
  link.textContent = label;
  return link;
}

for (const account of all(".social")) {
  if (instagram) {
    account.href = "https://www.instagram.com/" + instagram + "/";
    account.target = "_blank";
    account.rel = "noopener noreferrer";
  } else if (available) {
    account.hidden = true;
  } else {
    account.href = "#order";
    account.setAttribute("aria-label", "Instagram пока не подключён");
    account.onclick = event => {
      event.preventDefault();
      startOrder();
    };
  }
}

for (const el of all("[data-notice]")) {
  el.textContent = (paused ? "Сейчас не принимаю новые заказы. " : "") + (notice || "");
  el.hidden = !el.textContent;
}
for (const container of all(".channels")) {
  if (paused) continue;
  if (max) container.append(contactLink(max, "Написать в MAX"));
  if (instagram) container.append(contactLink("https://ig.me/m/" + instagram, "Написать в Instagram"));
  if (!available && !container.closest("dialog")) {
    const button = document.createElement("button");
    button.className = "btn";
    button.textContent = "Обсудить заказ";
    button.onclick = () => startOrder();
    container.append(button);
  }
}
$("#contact-tip").hidden = paused || !available;
$("#draft").hidden = paused;
$("#draft").open = false;
if (!available && !paused) {
  $("#request-title").textContent = "Связь пока не подключена";
  $("#contact-tip").textContent = "Это демо. Можно подготовить текст, но отправить его с сайта пока нельзя.";
  $("#contact-tip").hidden = false;
}
if (paused) $("#request-title").textContent = "Приём заказов";
$("#share").hidden = $("#share-hint").hidden = !max;
function startOrder(cake, flavor) {
  document.querySelector("dialog[open]")?.close();
  if (cake || flavor) {
    $("#type").value = cake || "";
    $("#flavor").value = flavor || "";
  }
  const product = selectedProduct();
  $("#draft").open = !paused && Boolean(product?.variants?.length || product?.fillings?.length || product?.minPieces);
  const now = new Date();
  date.min = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  updateDraft();
  request.showModal();
}
all("[data-order]").forEach(button => button.onclick = () => startOrder());

function makePhoto(cake, alt = "") {
  const photo = document.createElement("span");
  photo.className = "photo";
  const image = new Image();
  image.alt = alt;
  image.loading = "lazy";
  image.src = photoURL(cake.photo);
  photo.append(image);
  return photo;
}

function priceLabel(cake) {
  if (cake.variants?.length) return cake.variants.join("\n");
  if (cake.minPieces) return [cake.price, "от " + cake.minPieces + " шт."].filter(Boolean).join("\n");
  return [cake.size, cake.price].filter(Boolean).join(" · ");
}

function showDessert(cake) {
  const views = [cake, ...(cake.views || [])];
  const thumbs = $("#views");
  thumbs.replaceChildren();
  thumbs.hidden = views.length < 2;
  let selected = 0;
  function select(index) {
    selected = index;
    const view = views[index];
    $("#photo").replaceChildren(makePhoto(view, [cake.name, view.caption].filter(Boolean).join(" — ")));
    $("#photo-caption").textContent = view.caption || "";
    for (const [i, thumb] of Array.from(thumbs.children).entries()) {
      thumb.setAttribute("aria-pressed", String(i === index));
    }
  }
  $("#photo").ontouchend = null;
  $("#photo").ontouchstart = views.length < 2 ? null : event => {
    const start = event.touches[0];
    $("#photo").ontouchend = end => {
      const dx = end.changedTouches[0].clientX - start.clientX;
      const dy = end.changedTouches[0].clientY - start.clientY;
      if (Math.abs(dx) > Math.max(45, Math.abs(dy))) {
        select((selected + (dx < 0 ? 1 : -1) + views.length) % views.length);
      }
    };
  };
  views.forEach((view, index) => {
    const thumb = document.createElement("button");
    thumb.setAttribute("aria-label", view.caption || "Фото " + (index + 1));
    thumb.append(makePhoto(view));
    thumb.onclick = () => select(index);
    thumbs.append(thumb);
  });
  select(0);
  $("#design").textContent = cake.name;
  $("#portion").textContent = priceLabel(cake);
  const fillings = cake.fillings?.length ? "Начинки на выбор — " + cake.fillings.join(", ").toLowerCase() + "." : "";
  $("#description").textContent = [cake.detail, fillings].filter(Boolean).join(" ");
  $("#like").onclick = () => startOrder(cake.name);
  detail.showModal();
  detail.scrollTop = 0;
}

if (!cakes.length) {
  $("#ideas").hidden = true;
  $("nav a[href='#ideas']").hidden = true;
  $(".copy .btn").href = flavors.length ? "#flavors" : "#order";
  $(".copy .btn").firstChild.textContent = flavors.length ? "Выбрать начинку" : "Как заказать";
}
if (!flavors.length) {
  $("#flavors").hidden = true;
  $("nav a[href='#flavors']").hidden = true;
}
for (const cake of cakes) {
  const meta = priceLabel(cake);
  const label = meta && !meta.includes("\n") ? cake.name + " · " + meta : cake.name;
  $("#type").add(new Option(label, cake.name));
  const card = document.createElement("button");
  card.className = "card";
  card.append(makePhoto(cake), cake.name);
  if (meta) {
    const price = document.createElement("small");
    price.textContent = meta;
    card.append(price);
  }
  card.onclick = () => showDessert(cake);
  gallery.append(card);
}

function updateGallery() {
  let overflow = false;
  for (const card of gallery.children) {
    const outside = card.offsetLeft >= gallery.clientWidth;
    card.inert = outside;
    overflow ||= outside;
  }
  $(".previous").hidden = $(".next").hidden = !overflow;
}
function rotate(forward) {
  if (!gallery.children.length) return;
  if (forward) gallery.append(gallery.firstElementChild);
  else gallery.prepend(gallery.lastElementChild);
  updateGallery();
}
$(".previous").onclick = () => rotate(false);
$(".next").onclick = () => rotate(true);
new ResizeObserver(updateGallery).observe(gallery);
let touch;
gallery.ontouchstart = event => { touch = event.touches[0]; };
gallery.ontouchend = event => {
  if (!touch || $(".next").hidden) return;
  const dx = event.changedTouches[0].clientX - touch.clientX;
  const dy = event.changedTouches[0].clientY - touch.clientY;
  if (Math.abs(dx) > Math.max(45, Math.abs(dy))) rotate(dx < 0);
};

for (const flavor of flavors) {
  $("#flavor").add(new Option(flavor.name));
  const row = document.createElement("details");
  const title = document.createElement("summary");
  title.textContent = flavor.name + (flavor.price ? " · " + flavor.price : "");
  const text = document.createElement("p");
  text.textContent = flavor.detail;
  const button = document.createElement("button");
  button.className = "link";
  button.textContent = "Обсудить начинку";
  button.onclick = () => startOrder(cakes.find(cake => !cake.set && cake.name === flavor.name)?.name, flavor.name);
  row.append(title);
  if (flavor.photo) row.append(makePhoto(flavor, flavor.name + " в разрезе"));
  row.append(text, button);
  $("#options").append(row);
}

const message = $("#message");
function selectedProduct() {
  return cakes.find(item => item.name === $("#type").value);
}

function setChoices(field, options = [], placeholder) {
  field.parentElement.hidden = field.disabled = !options.length;
  field.replaceChildren();
  if (placeholder) field.add(new Option(placeholder, ""));
  for (const option of options) field.add(new Option(option));
}

let draftProduct;
function updateDraft() {
  const cake = $("#type").value;
  const product = selectedProduct();
  const byPiece = Boolean(product?.minPieces);
  const isSet = !byPiece && Boolean(product?.set || product?.variants?.length);
  if (draftProduct !== product) {
    draftProduct = product;
    setChoices($("#variant"), product?.variants);
    setChoices($("#filling"), product?.fillings, "Пока не знаю");
    $("#pieces").min = $("#pieces").value = product?.minPieces || 1;
    $("#packs").value = 1;
  }
  const fixedFlavor = flavors.some(item => item.name === cake);
  const chooseFlavor = flavors.length > 0 && !isSet && !byPiece && !fixedFlavor && !product?.fillings?.length;
  $("#flavor").parentElement.hidden = !chooseFlavor;
  $("#guest-count").hidden = $("#guests").disabled = isSet || byPiece;
  $("#pack-count").hidden = $("#packs").disabled = !isSet;
  $("#piece-count").hidden = $("#pieces").disabled = !byPiece;
  if (available) {
    $("#contact-tip").textContent = byPiece
      ? "Укажите дату и количество штук. Минимальный заказ — " + product.minPieces + " шт."
      : isSet ? "Напишите, сколько коробок нужно и на какую дату."
      : "Напишите дату и число гостей. Я помогу с размером и оформлением.";
  }
  const flavor = chooseFlavor ? $("#flavor").value : $("#filling").value;
  const variant = $("#variant").value;
  const day = date.value.split("-").reverse().join(".");
  const amount = byPiece ? $("#pieces").value : isSet ? $("#packs").value : $("#guests").value;
  const unit = byPiece ? "Штук" : isSet ? "Коробок" : "Гостей";
  const selection = byPiece ? priceLabel(product).replace("\n", " · ") : variant;
  $("#selection").textContent = [cake, selection, flavor].filter(Boolean).join(" · ");
  $("#selection").hidden = !(cake || flavor) || paused;
  message.value = [
    "Здравствуйте! Хочу заказать " + (cake || "десерт") + (day ? " на " + day : "") + ".",
    variant && "В коробке — " + variant + ".",
    amount && unit + " — " + amount + ".",
    flavor && "Начинка — " + flavor + ".",
    $("#extra").value.trim(),
    day ? "Получится приготовить к этой дате?" : "Подскажите, пожалуйста, ближайшую свободную дату."
  ].filter(Boolean).join("\n");
  $("#status").textContent = "";
  message.hidden = true;
  if (max) $("#share").href = "https://max.ru/:share?text=" + encodeURIComponent(message.value);
}
form.oninput = updateDraft;
$("#share").onclick = event => {
  if (!form.reportValidity()) event.preventDefault();
};
form.onsubmit = async event => {
  event.preventDefault();
  updateDraft();
  try {
    await navigator.clipboard.writeText(message.value);
    $("#status").textContent = "Текст скопирован";
  } catch {
    message.hidden = false;
    message.focus();
    message.select();
    $("#status").textContent = "Текст выделен. Выберите «Копировать» в меню устройства.";
  }
};
