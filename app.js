// 1. Initialize Supabase
const SUPABASE_URL = "https://fsycozopdrzlvtutuuvv.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_7ZPFurhAtqp-DXPoTxpjjA_-O980ipL";
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// State
let currentUser = null;
let isSignUpMode = false;
let resources = [];
let userUpvotedIds = new Set();
let selectedResourceId = null;

let activeView = "browse"; // "browse" | "my-uploads"
let currentCategory = "all";
let currentSemester = "all";
let currentSort = "newest";
let searchQuery = "";
let pendingUploadAfterLogin = false;

// DOM Elements
const resourceGrid = document.getElementById("resourceGrid");
const resultsMeta = document.getElementById("resultsMeta");
const archiveCount = document.getElementById("archiveCount");
const searchInput = document.getElementById("searchInput");
const filterTabs = document.getElementById("filterTabs");
const semesterFilter = document.getElementById("semesterFilter");
const sortSelect = document.getElementById("sortSelect");

const navBrowse = document.getElementById("navBrowse");
const navMyUploads = document.getElementById("navMyUploads");
const logoReset = document.getElementById("logoReset");

// Quick Peek Elements
const quickPeekPanel = document.getElementById("quickPeekPanel");
const peekBackdrop = document.getElementById("peekBackdrop");
const closePeekMobile = document.getElementById("closePeekMobile");
const peekCategory = document.getElementById("peekCategory");
const peekContent = document.getElementById("peekContent");

// Auth & Modals
const authBtn = document.getElementById("authBtn");
const userEmailBadge = document.getElementById("userEmailBadge");
const authModal = document.getElementById("authModal");
const closeAuthModal = document.getElementById("closeAuthModal");
const authForm = document.getElementById("authForm");
const authModalTitle = document.getElementById("authModalTitle");
const authSubmitBtn = document.getElementById("authSubmitBtn");
const authSwitchText = document.getElementById("authSwitchText");
const toggleAuthMode = document.getElementById("toggleAuthMode");
const authError = document.getElementById("authError");

const uploadModal = document.getElementById("uploadModal");
const openUploadModal = document.getElementById("openUploadModal");
const closeUploadModal = document.getElementById("closeUploadModal");
const uploadForm = document.getElementById("uploadForm");
const uploadSubmitBtn = document.getElementById("uploadSubmitBtn");

const editModal = document.getElementById("editModal");
const closeEditModal = document.getElementById("closeEditModal");
const editForm = document.getElementById("editForm");
const editSubmitBtn = document.getElementById("editSubmitBtn");

const previewModal = document.getElementById("previewModal");
const closePreviewModal = document.getElementById("closePreviewModal");
const previewTitle = document.getElementById("previewTitle");
const previewSubtitle = document.getElementById("previewSubtitle");
const previewBody = document.getElementById("previewBody");

// --- AUTHENTICATION ---

supabaseClient.auth.onAuthStateChange(async (_event, session) => {
  currentUser = session?.user || null;
  updateAuthUI();
  await fetchUserUpvotes();
  renderAll();

  if (currentUser && pendingUploadAfterLogin) {
    pendingUploadAfterLogin = false;
    authModal.classList.remove("active");
    uploadModal.classList.add("active");
  }
});

function updateAuthUI() {
  if (currentUser) {
    userEmailBadge.textContent = currentUser.email;
    userEmailBadge.style.display = "inline-block";
    authBtn.innerHTML = `<i class="fa-solid fa-arrow-right-from-bracket"></i> <span>Logout</span>`;
    navMyUploads.style.display = "inline-block";
  } else {
    userEmailBadge.style.display = "none";
    authBtn.innerHTML = `<i class="fa-solid fa-arrow-right-to-bracket"></i> <span>Login</span>`;
    navMyUploads.style.display = "none";

    if (activeView === "my-uploads") {
      setActiveView("browse");
    }
  }
}

async function fetchUserUpvotes() {
  if (!currentUser) {
    userUpvotedIds.clear();
    return;
  }
  const { data } = await supabaseClient
    .from("resource_upvotes")
    .select("resource_id")
    .eq("user_id", currentUser.id);

  userUpvotedIds = new Set((data || []).map(row => row.resource_id));
}

authBtn.addEventListener("click", async () => {
  if (currentUser) {
    await supabaseClient.auth.signOut();
  } else {
    pendingUploadAfterLogin = false;
    openAuthModal();
  }
});

function openAuthModal() {
  authError.style.color = "#dc2626";
  authError.textContent = "";
  authForm.reset();
  authModal.classList.add("active");
}

closeAuthModal.addEventListener("click", () => {
  authModal.classList.remove("active");
  pendingUploadAfterLogin = false;
});

toggleAuthMode.addEventListener("click", (e) => {
  e.preventDefault();
  isSignUpMode = !isSignUpMode;
  authError.textContent = "";
  authModalTitle.textContent = isSignUpMode ? "Create Student Account" : "Login to Upload Notes";
  authSubmitBtn.textContent = isSignUpMode ? "Sign Up" : "Login";
  authSwitchText.textContent = isSignUpMode ? "Already have an account?" : "Don't have an account?";
  toggleAuthMode.textContent = isSignUpMode ? "Login" : "Sign Up";
});

authForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  authError.style.color = "#dc2626";
  authError.textContent = "";
  authSubmitBtn.disabled = true;

  const email = document.getElementById("authEmail").value.trim();
  const password = document.getElementById("authPassword").value;

  const { data, error } = isSignUpMode
    ? await supabaseClient.auth.signUp({ email, password })
    : await supabaseClient.auth.signInWithPassword({ email, password });

  authSubmitBtn.disabled = false;

  if (error) {
    authError.textContent = error.message;
  } else if (isSignUpMode && !data.session) {
    authError.style.color = "#15803d";
    authError.textContent = "Account created! Check your email to confirm, then log in.";
  } else {
    authModal.classList.remove("active");
  }
});

// --- NAVIGATION & FILTERS ---

function setActiveView(view) {
  activeView = view;
  navBrowse.classList.toggle("active", view === "browse");
  navMyUploads.classList.toggle("active", view === "my-uploads");
  renderAll();
}

navBrowse.addEventListener("click", () => setActiveView("browse"));
navMyUploads.addEventListener("click", () => setActiveView("my-uploads"));
logoReset.addEventListener("click", (e) => {
  e.preventDefault();
  currentCategory = "all";
  currentSemester = "all";
  searchQuery = "";
  searchInput.value = "";
  semesterFilter.value = "all";
  document.querySelectorAll(".pill").forEach(p => p.classList.remove("active"));
  document.querySelector('.pill[data-category="all"]').classList.add("active");
  setActiveView("browse");
});

filterTabs.addEventListener("click", (e) => {
  const pill = e.target.closest(".pill");
  if (!pill) return;
  document.querySelectorAll(".pill").forEach(p => p.classList.remove("active"));
  pill.classList.add("active");
  currentCategory = pill.dataset.category;
  renderAll();
});

semesterFilter.addEventListener("change", (e) => {
  currentSemester = e.target.value;
  renderAll();
});

sortSelect.addEventListener("change", (e) => {
  currentSort = e.target.value;
  renderAll();
});

searchInput.addEventListener("input", (e) => {
  searchQuery = e.target.value.toLowerCase().trim();
  renderAll();
});

// --- UPLOAD, EDIT & DELETE ---

openUploadModal.addEventListener("click", () => {
  if (!currentUser) {
    pendingUploadAfterLogin = true;
    openAuthModal();
    return;
  }
  uploadModal.classList.add("active");
});

closeUploadModal.addEventListener("click", () => uploadModal.classList.remove("active"));

uploadForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser) return alert("Please login first.");

  const title = document.getElementById("title").value.trim();
  const courseCode = document.getElementById("courseCode").value.trim().toUpperCase();
  const semester = document.getElementById("semester").value;
  const subject = document.getElementById("subject").value.trim();
  const category = document.getElementById("category").value;
  const description = document.getElementById("description").value.trim();
  const author = document.getElementById("author").value.trim();
  const file = document.getElementById("fileInput").files[0];

  if (!file) return;
  if (file.size > 15 * 1024 * 1024) {
    return alert("Max file size is 15MB.");
  }

  uploadSubmitBtn.disabled = true;
  uploadSubmitBtn.textContent = "Uploading...";

  try {
    const fileExt = file.name.split(".").pop();
    const safeFileName = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${fileExt}`;
    const filePath = `${currentUser.id}/${safeFileName}`;

    const { error: storageError } = await supabaseClient.storage
      .from("study-materials")
      .upload(filePath, file);

    if (storageError) throw storageError;

    const { data: publicUrlData } = supabaseClient.storage
      .from("study-materials")
      .getPublicUrl(filePath);

    const { error: dbError } = await supabaseClient
      .from("resources")
      .insert([{
        title,
        course_code: courseCode,
        semester,
        subject,
        category,
        description,
        author,
        downloads: 0,
        upvotes: 0,
        file_url: publicUrlData.publicUrl,
        file_type: file.type,
        file_name: file.name,
        user_id: currentUser.id
      }]);

    if (dbError) throw dbError;

    uploadForm.reset();
    uploadModal.classList.remove("active");
    await fetchResources();
  } catch (err) {
    alert("Upload failed: " + err.message);
  } finally {
    uploadSubmitBtn.disabled = false;
    uploadSubmitBtn.textContent = "Publish Resource";
  }
});

window.openEditModal = function (id) {
  const item = resources.find(r => r.id === id);
  if (!item) return;

  document.getElementById("editId").value = item.id;
  document.getElementById("editTitle").value = item.title;
  document.getElementById("editCourseCode").value = item.course_code || "";
  document.getElementById("editSemester").value = item.semester || "Sem 1";
  document.getElementById("editSubject").value = item.subject;
  document.getElementById("editCategory").value = item.category;
  document.getElementById("editDescription").value = item.description || "";

  editModal.classList.add("active");
};

closeEditModal.addEventListener("click", () => editModal.classList.remove("active"));

editForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser) return;

  const id = Number(document.getElementById("editId").value);
  const title = document.getElementById("editTitle").value.trim();
  const courseCode = document.getElementById("editCourseCode").value.trim().toUpperCase();
  const semester = document.getElementById("editSemester").value;
  const subject = document.getElementById("editSubject").value.trim();
  const category = document.getElementById("editCategory").value;
  const description = document.getElementById("editDescription").value.trim();

  editSubmitBtn.disabled = true;
  editSubmitBtn.textContent = "Saving...";

  try {
    const { error } = await supabaseClient
      .from("resources")
      .update({ title, course_code: courseCode, semester, subject, category, description })
      .eq("id", id)
      .eq("user_id", currentUser.id);

    if (error) throw error;

    const idx = resources.findIndex(r => r.id === id);
    if (idx !== -1) {
      resources[idx] = { ...resources[idx], title, course_code: courseCode, semester, subject, category, description };
    }

    editModal.classList.remove("active");
    renderAll();
  } catch (err) {
    alert("Update failed: " + err.message);
  } finally {
    editSubmitBtn.disabled = false;
    editSubmitBtn.textContent = "Save Changes";
  }
});

window.deleteResource = async function (id) {
  if (!currentUser) return;
  const item = resources.find(r => r.id === id);
  if (!item || !confirm(`Delete "${item.title}" permanently?`)) return;

  try {
    const marker = "/study-materials/";
    const idx = item.file_url.indexOf(marker);
    if (idx !== -1) {
      const storagePath = decodeURIComponent(item.file_url.substring(idx + marker.length));
      await supabaseClient.storage.from("study-materials").remove([storagePath]);
    }

    const { error } = await supabaseClient
      .from("resources")
      .delete()
      .eq("id", id)
      .eq("user_id", currentUser.id);

    if (error) throw error;

    resources = resources.filter(r => r.id !== id);
    if (selectedResourceId === id) {
      selectedResourceId = resources[0]?.id || null;
      closeMobileSheet();
    }
    renderAll();
  } catch (err) {
    alert("Delete failed: " + err.message);
  }
};

// --- UPVOTE TOGGLE ---

window.toggleUpvote = async function (resourceId, event) {
  if (event) event.stopPropagation();
  if (!currentUser) {
    openAuthModal();
    return;
  }

  const item = resources.find(r => r.id === resourceId);
  if (!item) return;

  const alreadyUpvoted = userUpvotedIds.has(resourceId);
  if (alreadyUpvoted) {
    userUpvotedIds.delete(resourceId);
    item.upvotes = Math.max((item.upvotes || 0) - 1, 0);
  } else {
    userUpvotedIds.add(resourceId);
    item.upvotes = (item.upvotes || 0) + 1;
  }
  renderAll();

  const { error } = alreadyUpvoted
    ? await supabaseClient.from("resource_upvotes").delete().eq("resource_id", resourceId).eq("user_id", currentUser.id)
    : await supabaseClient.from("resource_upvotes").insert([{ resource_id: resourceId, user_id: currentUser.id }]);

  if (error) {
    await fetchUserUpvotes();
    await fetchResources();
  }
};

// --- RENDER CARDS & QUICK PEEK ---

async function fetchResources() {
  const { data, error } = await supabaseClient
    .from("resources")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    resourceGrid.innerHTML = `<div class="empty-box">Error loading resources: ${error.message}</div>`;
    return;
  }

  resources = data || [];
  if (!selectedResourceId && resources.length > 0) {
    selectedResourceId = resources[0].id;
  }
  renderAll();
}

function getTagClass(category) {
  if (category === "Sample Papers") return "sample";
  if (category === "Photo Notes") return "photo";
  if (category === "Assignments") return "assign";
  return "";
}

function renderAll() {
  archiveCount.textContent = `${resources.length} Materials • 8 Semesters`;

  const filtered = resources
    .filter(item => {
      if (activeView === "my-uploads") {
        if (!currentUser || item.user_id !== currentUser.id) return false;
      }
      const matchCat = currentCategory === "all" || item.category === currentCategory;
      const matchSem = currentSemester === "all" || (item.semester || "Sem 1") === currentSemester;
      const q = searchQuery;
      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        (item.course_code || "").toLowerCase().includes(q) ||
        item.author.toLowerCase().includes(q);

      return matchCat && matchSem && matchSearch;
    })
    .sort((a, b) => {
      if (currentSort === "upvotes") return (b.upvotes || 0) - (a.upvotes || 0);
      if (currentSort === "downloads") return (b.downloads || 0) - (a.downloads || 0);
      return new Date(b.created_at) - new Date(a.created_at);
    });

  resultsMeta.textContent = `SHOWING ${filtered.length} OF ${resources.length} RESOURCES`;

  if (filtered.length === 0) {
    resourceGrid.innerHTML = `
      <div class="empty-box">
        <i class="fa-regular fa-folder-open fa-2x" style="margin-bottom: 10px;"></i>
        <h3>No matching resources</h3>
        <p>Try clearing your filters or upload a new note.</p>
      </div>
    `;
    renderQuickPeek(null);
    return;
  }

  if (!filtered.some(r => r.id === selectedResourceId)) {
    selectedResourceId = filtered[0].id;
  }

  resourceGrid.innerHTML = filtered.map(item => {
    const isSelected = item.id === selectedResourceId;
    const isUpvoted = userUpvotedIds.has(item.id);
    const codePrefix = item.course_code ? `${item.course_code} • ` : `${item.subject} • `;

    return `
      <article class="res-card ${isSelected ? "selected" : ""}" onclick="selectCard(${item.id})">
        <div>
          <div class="res-card-top">
            <span class="course-meta">${codePrefix}${(item.semester || "SEM 1").toUpperCase()}</span>
            <span class="type-tag ${getTagClass(item.category)}">${item.category}</span>
          </div>
          <h3>${item.title}</h3>
        </div>
        <div class="res-card-foot">
          <span>By ${item.author}</span>
          <div class="foot-stats">
            <span>${(item.downloads || 0).toLocaleString()} downloads</span>
            <button class="upvote-chip ${isUpvoted ? "active" : ""}" onclick="toggleUpvote(${item.id}, event)">
              <i class="fa-solid fa-thumbs-up"></i> ${item.upvotes || 0}
            </button>
          </div>
        </div>
      </article>
    `;
  }).join("");

  const activeItem = filtered.find(r => r.id === selectedResourceId) || filtered[0];
  renderQuickPeek(activeItem);
}

window.selectCard = function (id) {
  selectedResourceId = id;
  renderAll();

  // On mobile/tablet (< 960px), slide up the Quick Peek bottom sheet when a card is tapped
  if (window.innerWidth <= 960) {
    quickPeekPanel.classList.add("open-sheet");
    peekBackdrop.classList.add("active");
  }
};

function closeMobileSheet() {
  quickPeekPanel.classList.remove("open-sheet");
  peekBackdrop.classList.remove("active");
}

closePeekMobile.addEventListener("click", closeMobileSheet);
peekBackdrop.addEventListener("click", closeMobileSheet);

function renderQuickPeek(item) {
  if (!item) {
    peekCategory.textContent = "—";
    peekContent.innerHTML = `
      <div class="peek-placeholder">
        <i class="fa-regular fa-hand-pointer"></i>
        <p>Select a note card to view details and preview.</p>
      </div>
    `;
    return;
  }

  peekCategory.textContent = item.category;
  peekCategory.className = `type-tag ${getTagClass(item.category)}`;

  const isOwner = currentUser && currentUser.id === item.user_id;
  const codePrefix = item.course_code ? `${item.course_code} • ` : `${item.subject} • `;
  const desc = item.description || `Shared ${item.category.toLowerCase()} for ${item.subject} (${item.semester || "Sem 1"}).`;
  const safeFileName = item.file_name.replace(/'/g, "\\'");
  const isImage = item.file_type.startsWith("image/") || /\.(jpg|jpeg|png|webp)$/i.test(item.file_name);

  peekContent.innerHTML = `
    <span class="course-meta">${codePrefix}${(item.semester || "SEM 1").toUpperCase()}</span>
    <h2 class="peek-title">${item.title}</h2>
    <p class="peek-desc">${desc}</p>

    <div class="peek-preview-box">
      <div class="peek-preview-head">
        <span>PAGE 1 PREVIEW</span>
        <span>${item.file_name}</span>
      </div>
      <div class="peek-thumb-wrap" id="peekThumbWrap">
        ${
          isImage
            ? `<img src="${item.file_url}" alt="${item.title}" />`
            : `<canvas id="peekPdfCanvas"></canvas>`
        }
      </div>
    </div>

    <div class="peek-meta-grid">
      <div><span>Contributor</span><strong>${item.author}</strong></div>
      <div><span>Downloads</span><strong>${(item.downloads || 0).toLocaleString()}</strong></div>
    </div>

    <div class="peek-actions">
      <button class="btn-primary btn-block" onclick="previewResource(${item.id})">
        <i class="fa-regular fa-eye"></i> Preview Full Document
      </button>
      <button class="btn-secondary btn-block" onclick="downloadResource(${item.id}, '${item.file_url}', '${safeFileName}', this)">
        <i class="fa-solid fa-download"></i> Download File
      </button>
      ${
        isOwner
          ? `<div class="owner-bar">
               <button class="btn-secondary" onclick="openEditModal(${item.id})"><i class="fa-solid fa-pen"></i> Edit</button>
               <button class="btn-danger-soft" onclick="deleteResource(${item.id})"><i class="fa-solid fa-trash"></i> Delete</button>
             </div>`
          : ""
      }
    </div>
  `;

  if (!isImage) {
    renderFirstPageThumbnail(item.file_url);
  }
}

async function renderFirstPageThumbnail(url) {
  const canvas = document.getElementById("peekPdfCanvas");
  if (!canvas || typeof pdfjsLib === "undefined") return;

  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc =
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    const pdf = await pdfjsLib.getDocument(url).promise;
    const page = await pdf.getPage(1);
    const viewport = page.getViewport({ scale: 0.75 });
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
  } catch {
    const wrap = document.getElementById("peekThumbWrap");
    if (wrap) wrap.innerHTML = `<span style="font-size:0.8rem;color:#64748b;padding:20px;">Tap "Preview Full Document" to read</span>`;
  }
}

// --- MOBILE-FRIENDLY PDF.JS FULL PREVIEW & FORCED DOWNLOAD ---

window.previewResource = async function (id) {
  const item = resources.find(r => r.id === id);
  if (!item) return;

  closeMobileSheet();
  previewTitle.textContent = item.title;
  previewSubtitle.textContent = `${item.subject} • ${item.semester || "Sem 1"} • By ${item.author}`;
  previewModal.classList.add("active");

  const isPdf = item.file_type === "application/pdf" || item.file_name.toLowerCase().endsWith(".pdf");
  const isImage = item.file_type.startsWith("image/") || /\.(jpg|jpeg|png|webp|gif)$/i.test(item.file_name);

  if (isImage) {
    previewBody.innerHTML = `<img src="${item.file_url}" alt="${item.title}" />`;
  } else if (isPdf) {
    previewBody.innerHTML = `<p style="padding:36px;"><i class="fa-solid fa-spinner fa-spin"></i> Rendering PDF pages for mobile...</p>`;
    try {
      pdfjsLib.GlobalWorkerOptions.workerSrc =
        "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

      const pdf = await pdfjsLib.getDocument(item.file_url).promise;
      const stack = document.createElement("div");
      stack.className = "pdf-canvas-stack";

      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 1.5 });
        const canvas = document.createElement("canvas");
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
        stack.appendChild(canvas);
      }

      previewBody.innerHTML = "";
      previewBody.appendChild(stack);
    } catch (err) {
      previewBody.innerHTML = `<p style="padding:20px;">Could not render PDF (${err.message}). <a href="${item.file_url}" target="_blank">Open directly</a></p>`;
    }
  } else {
    previewBody.innerHTML = `<p style="padding:20px;">Preview unavailable. Tap Download File.</p>`;
  }
};

closePreviewModal.addEventListener("click", () => {
  previewModal.classList.remove("active");
  previewBody.innerHTML = "";
});

window.downloadResource = async function (id, url, fileName, btn) {
  const orig = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Downloading...`;

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = fileName || "NoteVault-File";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(blobUrl);

    await supabaseClient.rpc("increment_downloads", { resource_id: id });
    const item = resources.find(r => r.id === id);
    if (item) {
      item.downloads = (item.downloads || 0) + 1;
      renderAll();
    }
  } catch (err) {
    alert("Download failed: " + err.message);
  } finally {
    btn.disabled = false;
    btn.innerHTML = orig;
  }
};

// --- REALTIME SYNC & TOASTS ---

function showToast(html) {
  const container = document.getElementById("toastContainer");
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.innerHTML = `<i class="fa-solid fa-bell" style="color:#38bdf8;"></i> <span>${html}</span>`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
}

supabaseClient
  .channel("public:resources")
  .on("postgres_changes", { event: "*", schema: "public", table: "resources" }, (payload) => {
    if (payload.eventType === "INSERT") {
      if (!resources.some(r => r.id === payload.new.id)) {
        resources.unshift(payload.new);
        renderAll();
        showToast(`New upload: <strong>${payload.new.title}</strong>`);
      }
    } else if (payload.eventType === "UPDATE") {
      const idx = resources.findIndex(r => r.id === payload.new.id);
      if (idx !== -1) {
        resources[idx] = payload.new;
        renderAll();
      }
    } else if (payload.eventType === "DELETE") {
      resources = resources.filter(r => r.id !== payload.old.id);
      renderAll();
    }
  })
  .subscribe();

// Start
fetchResources();
