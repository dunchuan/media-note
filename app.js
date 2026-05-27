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

const dbName = "UploadHubLocalStore";
const storeName = "items";

let currentType = "image";
let items = [];
let editingId = null;
let db = null;
let objectUrls = [];

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(dbName, 1);

    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(storeName)) {
        database.createObjectStore(storeName, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function readSavedItems() {
  if (!db) {
    return Promise.resolve([]);
  }

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readonly");
    const request = transaction.objectStore(storeName).getAll();

    request.onsuccess = () => resolve(request.result.sort((a, b) => a.createdAt - b.createdAt));
    request.onerror = () => reject(request.error);
  });
}

function saveItem(item) {
  if (!db) {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readwrite");
    transaction.objectStore(storeName).put(item);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
  });
}

function deleteSavedItem(id) {
  if (!db) {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readwrite");
    transaction.objectStore(storeName).delete(id);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
  });
}

function clearSavedItems() {
  if (!db) {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readwrite");
    transaction.objectStore(storeName).clear();
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
  });
}

function createPreviewUrl(file) {
  if (!file) {
    return "";
  }

  const url = URL.createObjectURL(file);
  objectUrls.push(url);
  return url;
}

function revokePreviewUrls() {
  objectUrls.forEach((url) => URL.revokeObjectURL(url));
  objectUrls = [];
}

function renderApp() {
  renderNav();
  renderContent();
  updateActiveNav();
}

function createMediaItem({ id, type, title, file, createdAt }) {
  return {
    id,
    type,
    title,
    file,
    fileName: file.name,
    fileType: file.type,
    createdAt,
  };
}

function createTextItem({ id, title, text, createdAt }) {
  return {
    id,
    type: "text",
    title,
    text,
    createdAt,
  };
}

async function persistChange(action) {
  try {
    await action();
    return true;
  } catch (error) {
    console.error("本地保存失败：", error);
    alert("本地保存失败，可能是浏览器存储空间不足。请删除一些内容后再试。");
    return false;
  }
}

async function initializeApp() {
  try {
    db = await openDatabase();
    items = await readSavedItems();
  } catch (error) {
    console.error("本地保存初始化失败：", error);
  }

  renderApp();
}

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
  revokePreviewUrls();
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
      image.src = createPreviewUrl(item.file);
      image.alt = item.title;
      body.appendChild(image);
    }

    if (item.type === "video") {
      const video = document.createElement("video");
      video.src = createPreviewUrl(item.file);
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

form.addEventListener("submit", async (event) => {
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
        updatedItem.file = file;
        updatedItem.fileName = file.name;
        updatedItem.fileType = file.type;
      }
    }

    const targetId = editingId;
    const saved = await persistChange(() => saveItem(updatedItem));
    if (!saved) {
      return;
    }
    items = items.map((entry, index) => (index === itemIndex ? updatedItem : entry));
    resetFormMode();
    renderApp();
    document.getElementById(targetId).scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }

  const id = `content-${Date.now()}`;
  const createdAt = Date.now();
  let newItem = null;

  if (currentType === "text") {
    const text = textInput.value.trim();
    if (!text) {
      textInput.focus();
      return;
    }
    newItem = createTextItem({ id, title, text, createdAt });
  } else {
    const file = fileInput.files[0];
    if (!file) {
      fileInput.focus();
      return;
    }
    newItem = createMediaItem({ id, type: currentType, title, file, createdAt });
  }

  items = [...items, newItem];
  const saved = await persistChange(() => saveItem(newItem));
  if (!saved) {
    items = items.filter((item) => item.id !== newItem.id);
    return;
  }
  resetFormMode();
  renderApp();
  document.getElementById(id).scrollIntoView({ behavior: "smooth", block: "start" });
});

cancelEditButton.addEventListener("click", () => {
  resetFormMode();
});

clearButton.addEventListener("click", async () => {
  const saved = await persistChange(clearSavedItems);
  if (!saved) {
    return;
  }
  items = [];
  revokePreviewUrls();
  resetFormMode();
  renderApp();
});

navList.addEventListener("click", (event) => {
  const button = event.target.closest(".nav-edit-button");
  if (!button) {
    return;
  }

  startEdit(button.dataset.id);
});

contentGrid.addEventListener("click", async (event) => {
  const editButton = event.target.closest(".edit-button");
  if (editButton) {
    startEdit(editButton.dataset.id);
    return;
  }

  const deleteButton = event.target.closest(".delete-button");
  if (!deleteButton) {
    return;
  }

  if (editingId === deleteButton.dataset.id) {
    resetFormMode();
  }

  const saved = await persistChange(() => deleteSavedItem(deleteButton.dataset.id));
  if (!saved) {
    return;
  }
  items = items.filter((entry) => entry.id !== deleteButton.dataset.id);
  renderApp();
});

window.addEventListener("scroll", updateActiveNav, { passive: true });
window.addEventListener("beforeunload", revokePreviewUrls);
initializeApp();
