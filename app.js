const form = document.querySelector("#uploadForm");
const titleInput = document.querySelector("#titleInput");
const fileInput = document.querySelector("#fileInput");
const textInput = document.querySelector("#textInput");
const fileControl = document.querySelector("#fileControl");
const textControl = document.querySelector("#textControl");
const fileHint = document.querySelector("#fileHint");
const submitButton = document.querySelector("#submitButton");
const cancelEditButton = document.querySelector("#cancelEditButton");
const tabs = Array.from(document.querySelectorAll(".type-tab"));
const navList = document.querySelector("#navList");
const contentGrid = document.querySelector("#contentGrid");
const emptyState = document.querySelector("#emptyState");
const clearButton = document.querySelector("#clearButton");

const typeLabels = {
  image: "图片",
  video: "视频",
  text: "文字",
};

let currentType = "image";
let items = [];
let editingId = null;

function setType(type) {
  currentType = type;

  tabs.forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.type === type);
    tab.disabled = Boolean(editingId) && tab.dataset.type !== type;
  });

  const isText = type === "text";
  fileControl.classList.toggle("hidden", isText);
  textControl.classList.toggle("hidden", !isText);
  fileHint.classList.toggle("hidden", isText || !editingId);
  fileInput.accept = type === "video" ? "video/*" : "image/*";
  fileInput.value = "";
  if (!editingId) {
    textInput.value = "";
  }
}

function resetFormMode() {
  editingId = null;
  form.reset();
  submitButton.textContent = "添加到页面";
  cancelEditButton.classList.add("hidden");
  setType(currentType);
}

function createDefaultTitle(type) {
  const count = items.filter((item) => item.type === type).length + 1;
  return `${typeLabels[type]}内容 ${count}`;
}

function renderNav() {
  navList.innerHTML = "";

  items.forEach((item, index) => {
    const row = document.createElement("div");
    const link = document.createElement("a");
    const badge = document.createElement("span");
    const label = document.createElement("span");
    const editButton = document.createElement("button");

    row.className = "nav-item";
    link.className = "nav-link";
    link.href = `#${item.id}`;
    badge.className = "nav-badge";
    badge.textContent = index + 1;
    label.textContent = item.title;
    link.append(badge, label);
    editButton.className = "nav-edit-button";
    editButton.type = "button";
    editButton.dataset.id = item.id;
    editButton.textContent = "修改";
    row.append(link, editButton);
    navList.appendChild(row);
  });
}

function renderContent() {
  contentGrid.innerHTML = "";
  emptyState.classList.toggle("hidden", items.length > 0);

  items.forEach((item) => {
    const card = document.createElement("article");
    card.id = item.id;
    card.className = "content-card";

    const header = document.createElement("header");
    const headingWrap = document.createElement("div");
    const title = document.createElement("h3");
    const pill = document.createElement("span");
    const actions = document.createElement("div");
    const editButton = document.createElement("button");
    const removeButton = document.createElement("button");

    header.className = "card-header";
    headingWrap.className = "card-title-group";
    actions.className = "card-actions";
    title.textContent = item.title;
    pill.className = "type-pill";
    pill.textContent = typeLabels[item.type];
    editButton.className = "edit-button";
    editButton.type = "button";
    editButton.dataset.id = item.id;
    editButton.textContent = "修改";
    removeButton.className = "delete-button";
    removeButton.type = "button";
    removeButton.dataset.id = item.id;
    removeButton.textContent = "删除";
    headingWrap.append(title, pill);
    actions.append(editButton, removeButton);
    header.append(headingWrap, actions);

    const body = document.createElement("div");
    body.className = "card-body";

    if (item.type === "image") {
      const image = document.createElement("img");
      image.src = item.source;
      image.alt = item.title;
      body.appendChild(image);
    }

    if (item.type === "video") {
      const video = document.createElement("video");
      video.src = item.source;
      video.controls = true;
      video.preload = "metadata";
      body.appendChild(video);
    }

    if (item.type === "text") {
      const text = document.createElement("p");
      text.className = "text-content";
      text.textContent = item.text;
      body.appendChild(text);
    }

    card.append(header, body);
    contentGrid.appendChild(card);
  });
}

function startEdit(id) {
  const item = items.find((entry) => entry.id === id);
  if (!item) {
    return;
  }

  editingId = id;
  titleInput.value = item.title;
  textInput.value = item.text || "";
  submitButton.textContent = "保存修改";
  cancelEditButton.classList.remove("hidden");
  setType(item.type);
  document.getElementById("upload-panel").scrollIntoView({ behavior: "smooth", block: "start" });
  titleInput.focus();
}

function updateActiveNav() {
  const links = Array.from(document.querySelectorAll(".nav-link"));
  const activeId =
    items.find((item) => {
      const rect = document.getElementById(item.id)?.getBoundingClientRect();
      return rect && rect.top < window.innerHeight * 0.45 && rect.bottom > 120;
    })?.id || "upload-panel";

  links.forEach((link) => {
    link.classList.toggle("active", link.getAttribute("href") === `#${activeId}`);
  });
}

tabs.forEach((tab) => {
  tab.addEventListener("click", () => setType(tab.dataset.type));
});

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const title = titleInput.value.trim() || createDefaultTitle(currentType);

  if (editingId) {
    const itemIndex = items.findIndex((entry) => entry.id === editingId);
    const item = items[itemIndex];
    if (!item) {
      resetFormMode();
      return;
    }

    const updatedItem = { ...item, title };

    if (item.type === "text") {
      const text = textInput.value.trim();
      if (!text) {
        textInput.focus();
        return;
      }
      updatedItem.text = text;
    } else {
      const file = fileInput.files[0];
      if (file) {
        URL.revokeObjectURL(item.source);
        updatedItem.source = URL.createObjectURL(file);
      }
    }

    items = items.map((entry, index) => (index === itemIndex ? updatedItem : entry));
    const targetId = editingId;
    resetFormMode();
    renderNav();
    renderContent();
    document.getElementById(targetId).scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }

  const id = `content-${Date.now()}`;

  if (currentType === "text") {
    const text = textInput.value.trim();
    if (!text) {
      textInput.focus();
      return;
    }
    items = [...items, { id, type: currentType, title, text }];
  } else {
    const file = fileInput.files[0];
    if (!file) {
      fileInput.focus();
      return;
    }
    items = [...items, { id, type: currentType, title, source: URL.createObjectURL(file) }];
  }

  resetFormMode();
  renderNav();
  renderContent();
  document.getElementById(id).scrollIntoView({ behavior: "smooth", block: "start" });
});

cancelEditButton.addEventListener("click", () => {
  resetFormMode();
});

clearButton.addEventListener("click", () => {
  items.forEach((item) => {
    if (item.source) {
      URL.revokeObjectURL(item.source);
    }
  });
  items = [];
  resetFormMode();
  renderNav();
  renderContent();
  updateActiveNav();
});

navList.addEventListener("click", (event) => {
  const button = event.target.closest(".nav-edit-button");
  if (!button) {
    return;
  }

  startEdit(button.dataset.id);
});

contentGrid.addEventListener("click", (event) => {
  const editButton = event.target.closest(".edit-button");
  if (editButton) {
    startEdit(editButton.dataset.id);
    return;
  }

  const deleteButton = event.target.closest(".delete-button");
  if (!deleteButton) {
    return;
  }

  const item = items.find((entry) => entry.id === deleteButton.dataset.id);
  if (item?.source) {
    URL.revokeObjectURL(item.source);
  }

  if (editingId === deleteButton.dataset.id) {
    resetFormMode();
  }

  items = items.filter((entry) => entry.id !== deleteButton.dataset.id);
  renderNav();
  renderContent();
  updateActiveNav();
});

window.addEventListener("scroll", updateActiveNav, { passive: true });
renderNav();
renderContent();
