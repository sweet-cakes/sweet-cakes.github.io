"use strict";

const $ = selector => document.querySelector(selector);
const all = selector => document.querySelectorAll(selector);
const { city, cakes, flavors, paused, notice } = bakery;
const brand = "Нужен тортик";
const photoURL = path => path.startsWith("photos/") ? path.split("/").map(encodeURIComponent).join("/") : path;
if (bakery.cover?.photo) {
  const cover = $(".cake");
  cover.src = photoURL(bakery.cover.photo);
  cover.alt = bakery.cover.description || "Торт домашней кондитерской «Нужен тортик»";
  cover.classList.add("custom-cover");
  $(".hero-credit").hidden = true;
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
    button.textContent = "Обсудить тортик";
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
  if (cake) $("#type").value = cake;
  if (flavor) $("#flavor").value = flavor;
  $("#draft").open = false;
  const now = new Date();
  date.min = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  updateDraft();
  request.showModal();
}
all("[data-order]").forEach(button => button.onclick = () => startOrder());

function makePhoto(cake) {
  const photo = document.createElement("span");
  photo.className = "photo";
  const image = new Image();
  image.alt = "";
  image.loading = "lazy";
  image.src = photoURL(cake.photo);
  photo.append(image);
  return photo;
}

const samples = cakes.filter(cake => cake.sample);
$("#gallery-title").textContent = samples.length ? "Идеи оформления" : "Мои работы";
$("#disclosure").hidden = !samples.length;
if (samples.length < cakes.length) $("#disclosure").textContent = "Примеры с пометкой «ИИ» созданы для вдохновения";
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
  const label = cake.name + (cake.price ? " · " + cake.price : "");
  $("#type").add(new Option(label, cake.name));
  const card = document.createElement("button");
  card.className = "card";
  card.append(makePhoto(cake), cake.name);
  if (cake.sample) {
    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = "ИИ";
    card.firstChild.append(badge);
  }
  if (cake.price) {
    const price = document.createElement("small");
    price.textContent = cake.price;
    card.append(price);
  }
  card.onclick = () => {
    $("#photo").replaceChildren(makePhoto(cake));
    $("#demo-label").hidden = !cake.sample;
    $("#description").hidden = !cake.detail;
    $("#description").textContent = cake.detail || "";
    $("#design").textContent = label;
    $("#like").onclick = () => startOrder(cake.name);
    detail.showModal();
  };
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
  button.onclick = () => startOrder(null, flavor.name);
  row.append(title);
  if (flavor.photo) row.append(makePhoto(flavor));
  row.append(text, button);
  $("#options").append(row);
}

const message = $("#message");
function updateDraft() {
  const cake = $("#type").value;
  const flavor = $("#flavor").value;
  const day = date.value.split("-").reverse().join(".");
  const guests = $("#guests").value;
  $("#selection").textContent = [cake, flavor].filter(Boolean).join(" · ");
  $("#selection").hidden = !(cake || flavor) || paused;
  message.value = [
    "Здравствуйте! Хочу заказать торт" + (day ? " на " + day : "") + ".",
    guests && "Гостей — " + guests + ".",
    cake && "Нравится оформление «" + cake + "».",
    flavor && "Начинка — " + flavor + ".",
    $("#extra").value.trim(),
    day ? "Свободна ли дата и сколько будет стоить торт?" : "Подскажите, пожалуйста, стоимость."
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
