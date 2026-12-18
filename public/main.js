"use strict";

const $ = selector => document.querySelector(selector);
const all = selector => document.querySelectorAll(selector);
const { name: brand, city, instagram, cakes, flavors, demo } = bakery;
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

for (const account of all(".social")) {
  if (instagram) {
    account.href = "https://www.instagram.com/" + encodeURIComponent(instagram) + "/";
    account.target = "_blank";
    account.rel = "noopener noreferrer";
    account.hidden = false;
  } else {
    account.onclick = event => {
      event.preventDefault();
      $("#instagram").showModal();
    };
  }
}

const gallery = $(".cards");
const detail = $("#detail");
const request = $("#request");
const form = $("#form");
const result = $("#result");
const date = $("#date");

function showForm() {
  result.hidden = true;
  form.hidden = false;
  const now = new Date();
  date.min = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
function startOrder(cake, flavor) {
  document.querySelector("dialog[open]")?.close();
  if (cake) $("#type").value = cake;
  if (flavor) $("#flavor").value = flavor;
  showForm();
  request.showModal();
}
all("[data-order]").forEach(button => button.onclick = () => startOrder());

function makePhoto(cake) {
  const photo = document.createElement("span");
  photo.className = "photo";
  const image = new Image();
  image.alt = "";
  image.src = cake.photo;
  photo.append(image);
  return photo;
}

if (!demo) {
  $("#gallery-title").textContent = "Мои работы";
  $("#disclosure").hidden = $("#demo-label").hidden = true;
}
for (const cake of cakes) {
  const label = cake.name + (cake.price ? " · " + cake.price : "");
  $("#type").add(new Option(label, cake.name));
  const card = document.createElement("button");
  card.className = "card";
  card.append(makePhoto(cake), cake.name);
  if (cake.price) {
    const price = document.createElement("small");
    price.textContent = cake.price;
    card.append(price);
  }
  card.onclick = () => {
    $("#photo").replaceChildren(makePhoto(cake));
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
  title.textContent = flavor.name;
  const text = document.createElement("p");
  text.textContent = flavor.detail;
  const button = document.createElement("button");
  button.className = "link";
  button.textContent = "Выбрать начинку";
  button.onclick = () => startOrder(null, flavor.name);
  row.append(title, text, button);
  $("#options").append(row);
}

const message = $("#message");
$("#hint").textContent = instagram
  ? "Скопируйте заявку и отправьте её в личные сообщения в Instagram."
  : "Это черновик. Отправка пока не подключена, текст можно скопировать и сохранить.";
form.onsubmit = event => {
  event.preventDefault();
  const day = date.value.split("-").reverse().join(".");
  const cake = $("#type").value;
  const flavor = $("#flavor").value;
  const notes = $("#extra").value.trim();
  message.value = [
    "Здравствуйте! Хочу заказать торт на " + day + ".",
    "Гостей — " + $("#guests").value + ".",
    cake ? "Нравится оформление «" + cake + "»." : "Нужна помощь с оформлением.",
    flavor ? "Начинка — " + flavor + "." : "Посоветуйте начинку, пожалуйста.",
    notes,
    "Свободна ли дата и сколько будет стоить торт?"
  ].filter(Boolean).join("\n");
  $("#status").textContent = "";
  form.hidden = true;
  result.hidden = false;
  $("#copy").focus();
};
$("#back").onclick = () => {
  showForm();
  $("#type").focus();
};
$("#copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(message.value);
    $("#status").textContent = "Текст скопирован";
  } catch {
    message.focus();
    message.select();
    $("#status").textContent = "Текст выделен. Выберите «Копировать» в меню устройства.";
  }
};
