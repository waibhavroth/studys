// 1. Initialize Supabase
const SUPABASE_URL = "https://fsycozopdrzlvtutuuvv.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_7ZPFurhAtqp-DXPoTxpjjA_-O980ipL";
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// 6-Semester BCA Syllabus Subject Catalog
const BCA_SUBJECTS = {
  "Sem 1": [
    { code: "CC101", title: "Mathematics Foundations to Computer Science - I" },
    { code: "SEC101", title: "Problem Solving Techniques" },
    { code: "CC102", title: "Computer Architecture" },
    { code: "AEC101", title: "General English - I" },
    { code: "MDE101", title: "Indian Knowledge System" },
    { code: "VAC101", title: "Environmental Science and Sustainability" },
    { code: "AEC102", title: "Additional Indian / Foreign Language" }
  ],
  "Sem 2": [
    { code: "CC103", title: "Mathematics Foundations to Computer Science - II" },
    { code: "CC104", title: "Data Structures" },
    { code: "CC105", title: "Operating Systems" },
    { code: "SEC102", title: "Object Oriented Programming using Java" },
    { code: "SEC103", title: "Web Technologies" },
    { code: "VAC102", title: "Indian Constitution" },
    { code: "AEC103", title: "Additional Indian / Foreign Language" }
  ],
  "Sem 3": [
    { code: "CC201", title: "Probability and Statistics" },
    { code: "CC202", title: "Data Base Management System" },
    { code: "SEC201", title: "Python Programming" },
    { code: "CC203", title: "Software Engineering" },
    { code: "DSE201", title: "Professional Elective - I" },
    { code: "VAC201", title: "Yoga / Sports / NCC / NSS / Disaster Management" }
  ],
  "Sem 4": [
    { code: "CC204", title: "Entrepreneurship and Startup Ecosystem" },
    { code: "CC205", title: "Computer Networks" },
    { code: "CC206", title: "Design and Analysis of Algorithm" },
    { code: "CC207", title: "Artificial Intelligence" },
    { code: "DSE202", title: "Professional Elective - II" },
    { code: "SEC202", title: "Design Thinking and Innovation" }
  ],
  "Sem 5": [
    { code: "DSE301", title: "Professional Elective - III" },
    { code: "DSE302", title: "Professional Elective - IV" },
    { code: "DSE303", title: "Professional Elective - V" },
    { code: "SEC301", title: "Quantitative Techniques" },
    { code: "SEC302", title: "Internship / Capstone Project" },
    { code: "SEC303", title: "Major Project (Evaluation in 6th Sem)" }
  ],
  "Sem 6": [
    { code: "CC301", title: "Generative AI" },
    { code: "DSE304", title: "Professional Elective - VI" },
    { code: "DSE305", title: "Professional Elective - VII" },
    { code: "AEC301", title: "Soft Skills" },
    { code: "SEC304", title: "Major Project" }
  ]
};

// Application State
let currentUser = null;
let isSignUpMode = false;
let resources = [];
let notices = [];
let noticeReplies = [];
let openReplyBoxes = new Set();
let userUpvotedIds = new Set();
let savedResourceIds = new Set(JSON.parse(localStorage.getItem("noteVaultSavedIds") || "[]"));
let selectedResourceId = null;
let lastPeekedId = null;
const pdfThumbnailCache = new Map();

let activeView = "browse"; // "browse" | "feed" | "my-uploads"
let currentCategory = "all";
let currentSemester = "all";
let currentSubject = "all";
let currentSort = "newest";
let searchQuery = "";
let pendingUploadAfterLogin = false;

// DOM Elements
const resourceGrid = document.getElementById("resourceGrid");
const resultsMeta = document.getElementById("resultsMeta");
const archiveCount = document.getElementById("archiveCount");
const searchBarWrap = document.getElementById("searchBarWrap");
const searchInput = document.getElementById("searchInput");
const controlsBar = document.getElementById("controlsBar");
const workspaceGrid = document.getElementById("workspaceGrid");
const filterTabs = document.getElementById("filterTabs");
const savedCountBadge = document.getElementById("savedCountBadge");
const semesterFilter = document.getElementById("semesterFilter");
const subjectFilter = document.getElementById("subjectFilter");
const sortSelect = document.getElementById("sortSelect");

const navBrowse = document.getElementById("navBrowse");
const navFeed = document.getElementById("navFeed");
const feedUnreadDot = document.getElementById("feedUnreadDot");
const navMyUploads = document.getElementById("navMyUploads");
const logoReset = document.getElementById("logoReset");

// Community Feed Elements
const feedSection = document.getElementById("feedSection");
const noticeAuthorInput = document.getElementById("noticeAuthor");
const noticeTagSelect = document.getElementById("noticeTag");
const noticeContentInput = document.getElementById("noticeContent");
const noticeCharCount = document.getElementById("noticeCharCount");
const postNoticeBtn = document.getElementById("postNoticeBtn");
const noticeFeedList = document.getElementById("noticeFeedList");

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
const uploadSemesterSelect = document.getElementById("semester");
const uploadSubjectSelect = document.getElementById("subject");
const uploadCourseCodeInput = document.getElementById("courseCode");

const editModal = document.getElementById("editModal");
const closeEditModal = document.getElementById("closeEditModal");
const editForm = document.getElementById("editForm");
const editSubmitBtn = document.getElementById("editSubmitBtn");
const editSemesterSelect = document.getElementById("editSemester");
const editSubjectSelect = document.getElementById("editSubject");
const editCourseCodeInput = document.getElementById("editCourseCode");

const previewModal = document.getElementById("previewModal");
const closePreviewModal = document.getElementById("closePreviewModal");
const previewTitle = document.getElementById("previewTitle");
const previewSubtitle = document.getElementById("previewSubtitle");
const previewBody = document.getElementById("previewBody");

// --- HELPER: ESCAPE & SHORTEN TEXT ---
function escapeHTML(str) {
  return String(str || "").replace(/[&<>"']/g, m => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[m]));
}

function shortSubjectLabel(title) {
  return title.length > 28 ? title.slice(0, 27).trim() + "…" : title;
}

// --- POPULATE 6-SEMESTER BCA SUBJECT DROPDOWNS ---
function populateSubjectFilter(sem = "all") {
  subjectFilter.innerHTML = `<option value="all">All Subjects</option>`;

  if (sem !== "all" && BCA_SUBJECTS[sem]) {
    BCA_SUBJECTS[sem].forEach(subj => {
      const opt = document.createElement("option");
      opt.value = subj.title;
      opt.textContent = `${subj.code} — ${shortSubjectLabel(subj.title)}`;
      subjectFilter.appendChild(opt);
    });
  } else {
    Object.entries(BCA_SUBJECTS).forEach(([semKey, list]) => {
      const group = document.createElement("optgroup");
      group.label = semKey.replace("Sem ", "Semester ");
      list.forEach(subj => {
        const opt = document.createElement("option");
        opt.value = subj.title;
        opt.textContent = `${subj.code} — ${shortSubjectLabel(subj.title)}`;
        group.appendChild(opt);
      });
      subjectFilter.appendChild(group);
    });
  }
}

function populateModalSubjects(selectEl, sem, selectedSubject = "") {
  const list = BCA_SUBJECTS[sem] || BCA_SUBJECTS["Sem 1"];
  selectEl.innerHTML = "";

  list.forEach(subj => {
    const opt = document.createElement("option");
    opt.value = subj.title;
    opt.dataset.code = subj.code;
    opt.textContent = `${subj.code} — ${subj.title}`;
    selectEl.appendChild(opt);
  });

  if (selectedSubject && !list.some(s => s.title.toLowerCase() === selectedSubject.toLowerCase())) {
    const legacyOpt = document.createElement("option");
    legacyOpt.value = selectedSubject;
    legacyOpt.textContent = selectedSubject;
    selectEl.insertBefore(legacyOpt, selectEl.firstChild);
    selectEl.value = selectedSubject;
  } else if (selectedSubject) {
    const match = list.find(s => s.title.toLowerCase() === selectedSubject.toLowerCase());
    if (match) selectEl.value = match.title;
  }
}

// Auto-fill course code when picking a BCA subject in Upload / Edit modals
uploadSemesterSelect.addEventListener("change", () => {
  populateModalSubjects(uploadSubjectSelect, uploadSemesterSelect.value);
  const selectedOpt = uploadSubjectSelect.selectedOptions[0];
  if (selectedOpt?.dataset.code) uploadCourseCodeInput.value = selectedOpt.dataset.code;
});

uploadSubjectSelect.addEventListener("change", () => {
  const selectedOpt = uploadSubjectSelect.selectedOptions[0];
  if (selectedOpt?.dataset.code) uploadCourseCodeInput.value = selectedOpt.dataset.code;
});

editSemesterSelect.addEventListener("change", () => {
  populateModalSubjects(editSubjectSelect, editSemesterSelect.value);
  const selectedOpt = editSubjectSelect.selectedOptions[0];
  if (selectedOpt?.dataset.code) editCourseCodeInput.value = selectedOpt.dataset.code;
});

editSubjectSelect.addEventListener("change", () => {
  const selectedOpt = editSubjectSelect.selectedOptions[0];
  if (selectedOpt?.dataset.code) editCourseCodeInput.value = selectedOpt.dataset.code;
});

// Initialize dropdowns on load
populateSubjectFilter("all");
populateModalSubjects(uploadSubjectSelect, uploadSemesterSelect.value);
uploadCourseCodeInput.value = uploadSubjectSelect.selectedOptions[0]?.dataset.code || "";

// --- AUTHENTICATION ---
supabaseClient.auth.onAuthStateChange(async (_event, session) => {
  currentUser = session?.user || null;
  updateAuthUI();
  await Promise.all([fetchUserUpvotes(), fetchUserBookmarks()]);
  renderAll(true);
  if (activeView === "feed") renderNotices();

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

async function fetchUserBookmarks() {
  if (!currentUser) {
    savedResourceIds = new Set(JSON.parse(localStorage.getItem("noteVaultSavedIds") || "[]"));
    updateSavedCountUI();
    return;
  }

  const { data } = await supabaseClient
    .from("saved_resources")
    .select("resource_id")
    .eq("user_id", currentUser.id);

  savedResourceIds = new Set((data || []).map(row => row.resource_id));
  localStorage.setItem("noteVaultSavedIds", JSON.stringify([...savedResourceIds]));
  updateSavedCountUI();
}

function updateSavedCountUI() {
  const validSaved = [...savedResourceIds].filter(id => resources.some(r => r.id === id));
  savedCountBadge.textContent = validSaved.length;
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
  authModalTitle.textContent = isSignUpMode ? "Create Student Account" : "Login to Continue";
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
  navFeed.classList.toggle("active", view === "feed");
  navMyUploads.classList.toggle("active", view === "my-uploads");

  const isFeed = view === "feed";
  feedSection.style.display = isFeed ? "block" : "none";
  controlsBar.style.display = isFeed ? "none" : "flex";
  resultsMeta.style.display = isFeed ? "none" : "block";
  workspaceGrid.style.display = isFeed ? "none" : "grid";
  searchBarWrap.style.visibility = isFeed ? "hidden" : "visible";

  if (isFeed) {
    feedUnreadDot.style.display = "none";
    renderNotices();
  } else {
    renderAll();
  }
}

navBrowse.addEventListener("click", () => setActiveView("browse"));
navFeed.addEventListener("click", () => setActiveView("feed"));
navMyUploads.addEventListener("click", () => setActiveView("my-uploads"));

logoReset.addEventListener("click", (e) => {
  e.preventDefault();
  currentCategory = "all";
  currentSemester = "all";
  currentSubject = "all";
  searchQuery = "";
  searchInput.value = "";
  semesterFilter.value = "all";
  populateSubjectFilter("all");
  subjectFilter.value = "all";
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
  currentSubject = "all";
  populateSubjectFilter(currentSemester);
  renderAll();
});

subjectFilter.addEventListener("change", (e) => {
  currentSubject = e.target.value;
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

// --- PERSONAL BOOKMARKS ---
window.toggleBookmark = async function (resourceId, event) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }

  const alreadySaved = savedResourceIds.has(resourceId);
  if (alreadySaved) {
    savedResourceIds.delete(resourceId);
  } else {
    savedResourceIds.add(resourceId);
  }

  localStorage.setItem("noteVaultSavedIds", JSON.stringify([...savedResourceIds]));
  updateSavedCountUI();

  const cardBtn = document.querySelector(`.bookmark-btn[data-bm-id="${resourceId}"]`);
  if (cardBtn) {
    cardBtn.classList.toggle("saved", !alreadySaved);
    cardBtn.innerHTML = `<i class="${!alreadySaved ? "fa-solid" : "fa-regular"} fa-bookmark"></i>`;
  }

  const peekBmBtn = document.getElementById("peekBookmarkBtn");
  if (peekBmBtn && selectedResourceId === resourceId) {
    peekBmBtn.classList.toggle("saved", !alreadySaved);
    peekBmBtn.innerHTML = `<i class="${!alreadySaved ? "fa-solid" : "fa-regular"} fa-bookmark"></i> ${!alreadySaved ? "Saved" : "Save"}`;
  }

  if (currentCategory === "saved" && alreadySaved) {
    renderAll();
  }

  if (currentUser) {
    if (alreadySaved) {
      await supabaseClient
        .from("saved_resources")
        .delete()
        .eq("resource_id", resourceId)
        .eq("user_id", currentUser.id);
    } else {
      await supabaseClient
        .from("saved_resources")
        .insert([{ resource_id: resourceId, user_id: currentUser.id }]);
    }
  }
};

// --- CLIENT-SIDE IMAGE COMPRESSION ---
function compressImageIfNeeded(file) {
  if (!file.type.startsWith("image/")) return Promise.resolve(file);

  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = 1500;
      let { width, height } = img;

      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      canvas.getContext("2d").drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (blob && blob.size < file.size) {
            const compressedName = file.name.replace(/\.[^.]+$/, ".jpg");
            resolve(new File([blob], compressedName, { type: "image/jpeg" }));
          } else {
            resolve(file);
          }
        },
        "image/jpeg",
        0.82
      );
    };
    img.onerror = () => resolve(file);
    img.src = url;
  });
}

// --- UPLOAD, EDIT & DELETE RESOURCES ---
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
  const rawFile = document.getElementById("fileInput").files[0];

  if (!rawFile) return;
  if (rawFile.size > 50 * 1024 * 1024) {
    return alert("Max file size on free plan is 50MB.");
  }

  uploadSubmitBtn.disabled = true;
  uploadSubmitBtn.textContent = "Uploading...";

  try {
    const file = await compressImageIfNeeded(rawFile);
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
    populateModalSubjects(uploadSubjectSelect, uploadSemesterSelect.value);
    uploadCourseCodeInput.value = uploadSubjectSelect.selectedOptions[0]?.dataset.code || "";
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

  const validSem = BCA_SUBJECTS[item.semester] ? item.semester : "Sem 1";

  document.getElementById("editId").value = item.id;
  document.getElementById("editTitle").value = item.title;
  document.getElementById("editCourseCode").value = item.course_code || "";
  document.getElementById("editSemester").value = validSem;
  populateModalSubjects(editSubjectSelect, validSem, item.subject);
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
    renderAll(true);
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
      lastPeekedId = null;
      closeMobileSheet();
    }
    renderAll(true);
  } catch (err) {
    alert("Delete failed: " + err.message);
  }
};

// --- TARGETED UPVOTE TOGGLE ---
window.toggleUpvote = async function (resourceId, event) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }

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

  const btn = document.querySelector(`.upvote-chip[data-upvote-id="${resourceId}"]`);
  if (btn) {
    btn.classList.toggle("active", !alreadyUpvoted);
    btn.innerHTML = `<i class="fa-solid fa-thumbs-up"></i> <span>${item.upvotes}</span>`;
  }

  const { error } = alreadyUpvoted
    ? await supabaseClient.from("resource_upvotes").delete().eq("resource_id", resourceId).eq("user_id", currentUser.id)
    : await supabaseClient.from("resource_upvotes").insert([{ resource_id: resourceId, user_id: currentUser.id }]);

  if (error) {
    await fetchUserUpvotes();
    await fetchResources();
  }
};

// --- RENDER CARDS & CACHED QUICK PEEK ---
async function fetchResources() {
  const { data, error } = await supabaseClient
    .from("resources")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    resourceGrid.innerHTML = `<div class="empty-box">Error loading resources: ${escapeHTML(error.message)}</div>`;
    return;
  }

  resources = data || [];
  updateSavedCountUI();
  if (!selectedResourceId && resources.length > 0) {
    selectedResourceId = resources[0].id;
  }
  renderAll(true);
}

function getTagClass(category) {
  if (category === "Sample Papers") return "sample";
  if (category === "Photo Notes") return "photo";
  if (category === "Assignments") return "assign";
  return "";
}

function renderAll(forcePeekRefresh = false) {
  archiveCount.textContent = `${resources.length} Materials • 6 Semesters`;
  updateSavedCountUI();

  const filtered = resources
    .filter(item => {
      if (activeView === "my-uploads") {
        if (!currentUser || item.user_id !== currentUser.id) return false;
      }

      let matchCat = true;
      if (currentCategory === "saved") {
        matchCat = savedResourceIds.has(item.id);
      } else if (currentCategory !== "all") {
        matchCat = item.category === currentCategory;
      }

      const matchSem = currentSemester === "all" || (item.semester || "Sem 1") === currentSemester;
      const matchSubj =
        currentSubject === "all" ||
        (item.subject || "").trim().toLowerCase() === currentSubject.toLowerCase();

      const q = searchQuery;
      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        (item.course_code || "").toLowerCase().includes(q) ||
        item.author.toLowerCase().includes(q);

      return matchCat && matchSem && matchSubj && matchSearch;
    })
    .sort((a, b) => {
      if (currentSort === "subject_asc") {
        return (a.subject || "").localeCompare(b.subject || "");
      }
      if (currentSort === "subject_desc") {
        return (b.subject || "").localeCompare(a.subject || "");
      }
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
        <p>${currentCategory === "saved" ? "Tap the bookmark icon on any note to save it for exams." : "Try clearing your filters or upload a new note."}</p>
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
    const isSaved = savedResourceIds.has(item.id);
    const codePrefix = item.course_code ? `${escapeHTML(item.course_code)} • ` : `${escapeHTML(item.subject)} • `;

    return `
      <article class="res-card ${isSelected ? "selected" : ""}" data-card-id="${item.id}" onclick="selectCard(${item.id})">
        <div>
          <div class="res-card-top">
            <span class="course-meta">${codePrefix}${escapeHTML((item.semester || "SEM 1").toUpperCase())}</span>
            <div class="res-card-badges">
              <span class="type-tag ${getTagClass(item.category)}">${escapeHTML(item.category)}</span>
              <button type="button" class="bookmark-btn ${isSaved ? "saved" : ""}" data-bm-id="${item.id}" onclick="toggleBookmark(${item.id}, event)" title="Save for exams">
                <i class="${isSaved ? "fa-solid" : "fa-regular"} fa-bookmark"></i>
              </button>
            </div>
          </div>
          <h3>${escapeHTML(item.title)}</h3>
          <p style="font-size: 0.8rem; color: var(--ink-muted); margin-top: -10px; margin-bottom: 12px;">${escapeHTML(item.subject)}</p>
        </div>
        <div class="res-card-foot">
          <span>By ${escapeHTML(item.author)}</span>
          <div class="foot-stats">
            <span data-dl-id="${item.id}">${(item.downloads || 0).toLocaleString()} dl</span>
            <button type="button" class="upvote-chip ${isUpvoted ? "active" : ""}" data-upvote-id="${item.id}" onclick="toggleUpvote(${item.id}, event)">
              <i class="fa-solid fa-thumbs-up"></i> <span>${item.upvotes || 0}</span>
            </button>
          </div>
        </div>
      </article>
    `;
  }).join("");

  const activeItem = filtered.find(r => r.id === selectedResourceId) || filtered[0];
  renderQuickPeek(activeItem, forcePeekRefresh);
}

window.selectCard = function (id) {
  selectedResourceId = id;

  document.querySelectorAll(".res-card").forEach(card => {
    card.classList.toggle("selected", Number(card.dataset.cardId) === id);
  });

  const activeItem = resources.find(r => r.id === id);
  renderQuickPeek(activeItem, false);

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

function renderQuickPeek(item, forceRefresh = false) {
  if (!item) {
    lastPeekedId = null;
    peekCategory.textContent = "—";
    peekContent.innerHTML = `
      <div class="peek-placeholder">
        <i class="fa-regular fa-hand-pointer"></i>
        <p>Select a note card to view details and preview.</p>
      </div>
    `;
    return;
  }

  if (!forceRefresh && lastPeekedId === item.id) return;
  lastPeekedId = item.id;

  peekCategory.textContent = item.category;
  peekCategory.className = `type-tag ${getTagClass(item.category)}`;

  const isOwner = currentUser && currentUser.id === item.user_id;
  const isSaved = savedResourceIds.has(item.id);
  const codePrefix = item.course_code ? `${escapeHTML(item.course_code)} • ` : `${escapeHTML(item.subject)} • `;
  const desc = item.description
    ? escapeHTML(item.description)
    : `Shared ${escapeHTML(item.category.toLowerCase())} for ${escapeHTML(item.subject)} (${escapeHTML(item.semester || "Sem 1")}).`;
  const safeFileName = item.file_name.replace(/'/g, "\\'");
  const isImage = item.file_type.startsWith("image/") || /\.(jpg|jpeg|png|webp)$/i.test(item.file_name);
  const cachedThumb = pdfThumbnailCache.get(item.file_url);

  peekContent.innerHTML = `
    <span class="course-meta">${codePrefix}${escapeHTML((item.semester || "SEM 1").toUpperCase())}</span>
    <h2 class="peek-title">${escapeHTML(item.title)}</h2>
    <p class="peek-desc">${desc}</p>

    <div class="peek-preview-box">
      <div class="peek-preview-head">
        <span>PAGE 1 PREVIEW</span>
        <span>${escapeHTML(item.file_name)}</span>
      </div>
      <div class="peek-thumb-wrap" id="peekThumbWrap">
        ${
          isImage
            ? `<img src="${item.file_url}" alt="${escapeHTML(item.title)}" />`
            : cachedThumb
              ? `<img src="${cachedThumb}" alt="Page 1 Preview" />`
              : `<canvas id="peekPdfCanvas"></canvas>`
        }
      </div>
    </div>

    <div class="peek-meta-grid">
      <div><span>Contributor</span><strong>${escapeHTML(item.author)}</strong></div>
      <div><span>Downloads</span><strong id="peekDownloadsCount">${(item.downloads || 0).toLocaleString()}</strong></div>
    </div>

    <div class="peek-actions">
      <button type="button" class="btn-primary btn-block" onclick="previewResource(${item.id})">
        <i class="fa-regular fa-eye"></i> Preview Full Document
      </button>
      <div class="peek-secondary-row">
        <button type="button" class="btn-secondary" onclick="downloadResource(${item.id}, '${item.file_url}', '${safeFileName}', this)">
          <i class="fa-solid fa-download"></i> Download
        </button>
        <button type="button" id="peekBookmarkBtn" class="btn-bookmark-peek ${isSaved ? "saved" : ""}" onclick="toggleBookmark(${item.id}, event)">
          <i class="${isSaved ? "fa-solid" : "fa-regular"} fa-bookmark"></i> ${isSaved ? "Saved" : "Save"}
        </button>
      </div>
      ${
        isOwner
          ? `<div class="owner-bar">
               <button type="button" class="btn-secondary" onclick="openEditModal(${item.id})"><i class="fa-solid fa-pen"></i> Edit</button>
               <button type="button" class="btn-danger-soft" onclick="deleteResource(${item.id})"><i class="fa-solid fa-trash"></i> Delete</button>
             </div>`
          : ""
      }
    </div>
  `;

  if (!isImage && !cachedThumb) {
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

    pdfThumbnailCache.set(url, canvas.toDataURL("image/png"));
  } catch {
    const wrap = document.getElementById("peekThumbWrap");
    if (wrap) {
      wrap.innerHTML = `<span style="font-size:0.8rem;color:#64748b;padding:20px;">Tap "Preview Full Document" to read</span>`;
    }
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
    previewBody.innerHTML = `<img src="${item.file_url}" alt="${escapeHTML(item.title)}" />`;
  } else if (isPdf) {
    previewBody.innerHTML = `<p style="padding:36px;"><i class="fa-solid fa-spinner fa-spin"></i> Rendering PDF pages...</p>`;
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
      previewBody.innerHTML = `<p style="padding:20px;">Could not render PDF (${escapeHTML(err.message)}). <a href="${item.file_url}" target="_blank">Open directly</a></p>`;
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
      const dlEl = document.querySelector(`[data-dl-id="${id}"]`);
      if (dlEl) dlEl.textContent = `${item.downloads.toLocaleString()} dl`;
      const peekDl = document.getElementById("peekDownloadsCount");
      if (peekDl && selectedResourceId === id) peekDl.textContent = item.downloads.toLocaleString();
    }
  } catch (err) {
    alert("Download failed: " + err.message);
  } finally {
    btn.disabled = false;
    btn.innerHTML = orig;
  }
};

// --- COMMUNITY FEED + REPLIES + "FULFILL REQUEST" LINK ---
noticeContentInput.addEventListener("input", () => {
  noticeCharCount.textContent = `${noticeContentInput.value.length} / 280`;
});

postNoticeBtn.addEventListener("click", async () => {
  if (!currentUser) {
    openAuthModal();
    return;
  }

  const content = noticeContentInput.value.trim();
  const authorName = noticeAuthorInput.value.trim() || currentUser.email.split("@")[0];
  const tag = noticeTagSelect.value;

  if (!content) return alert("Write a short message first.");

  postNoticeBtn.disabled = true;
  postNoticeBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Posting...`;

  try {
    const { error } = await supabaseClient
      .from("notices")
      .insert([{
        author_name: authorName,
        tag,
        content,
        user_id: currentUser.id
      }]);

    if (error) throw error;

    noticeContentInput.value = "";
    noticeCharCount.textContent = "0 / 280";
    await fetchNotices();
  } catch (err) {
    alert("Could not post: " + err.message);
  } finally {
    postNoticeBtn.disabled = false;
    postNoticeBtn.innerHTML = `<i class="fa-solid fa-paper-plane"></i> Post`;
  }
});

window.deleteNotice = async function (id) {
  if (!currentUser || !confirm("Delete this post?")) return;

  const { error } = await supabaseClient
    .from("notices")
    .delete()
    .eq("id", id)
    .eq("user_id", currentUser.id);

  if (!error) {
    notices = notices.filter(n => n.id !== id);
    renderNotices();
  }
};

window.toggleReplyBox = function (noticeId) {
  if (!currentUser) {
    openAuthModal();
    return;
  }
  if (openReplyBoxes.has(noticeId)) {
    openReplyBoxes.delete(noticeId);
  } else {
    openReplyBoxes.add(noticeId);
  }
  renderNotices();
};

window.submitReply = async function (noticeId, btnElement) {
  if (!currentUser) {
    openAuthModal();
    return;
  }

  const authorInput = document.getElementById(`replyAuthor-${noticeId}`);
  const linkSelect = document.getElementById(`replyLink-${noticeId}`);
  const textInput = document.getElementById(`replyText-${noticeId}`);

  const content = textInput.value.trim();
  const authorName = authorInput.value.trim() || currentUser.email.split("@")[0];
  const linkedResourceId = linkSelect.value ? Number(linkSelect.value) : null;

  if (!content && !linkedResourceId) {
    return alert("Write a reply or attach a note from the archive.");
  }

  btnElement.disabled = true;
  btnElement.textContent = "...";

  try {
    const { error } = await supabaseClient
      .from("notice_replies")
      .insert([{
        notice_id: noticeId,
        author_name: authorName,
        content: content || "Shared a matching resource from NoteVault:",
        linked_resource_id: linkedResourceId,
        user_id: currentUser.id
      }]);

    if (error) throw error;

    openReplyBoxes.delete(noticeId);
    await fetchNoticeReplies();
    renderNotices();
  } catch (err) {
    alert("Reply failed: " + err.message);
    btnElement.disabled = false;
    btnElement.textContent = "Reply";
  }
};

window.deleteReply = async function (replyId) {
  if (!currentUser || !confirm("Delete this reply?")) return;

  const { error } = await supabaseClient
    .from("notice_replies")
    .delete()
    .eq("id", replyId)
    .eq("user_id", currentUser.id);

  if (!error) {
    noticeReplies = noticeReplies.filter(r => r.id !== replyId);
    renderNotices();
  }
};

window.openLinkedResource = function (resourceId) {
  const item = resources.find(r => r.id === resourceId);
  if (!item) return alert("This resource was removed by its uploader.");

  currentCategory = "all";
  currentSemester = "all";
  currentSubject = "all";
  searchQuery = "";
  searchInput.value = "";
  semesterFilter.value = "all";
  populateSubjectFilter("all");
  subjectFilter.value = "all";
  document.querySelectorAll(".pill").forEach(p => p.classList.remove("active"));
  document.querySelector('.pill[data-category="all"]').classList.add("active");

  selectedResourceId = resourceId;
  setActiveView("browse");
  previewResource(resourceId);
};

async function fetchNotices() {
  const { data, error } = await supabaseClient
    .from("notices")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  if (!error) {
    notices = data || [];
    await fetchNoticeReplies();
    renderNotices();
  }
}

async function fetchNoticeReplies() {
  const { data, error } = await supabaseClient
    .from("notice_replies")
    .select("*")
    .order("created_at", { ascending: true });

  if (!error) {
    noticeReplies = data || [];
  }
}

function renderNotices() {
  if (notices.length === 0) {
    noticeFeedList.innerHTML = `
      <div class="empty-box">
        <i class="fa-regular fa-comments fa-2x" style="margin-bottom:8px;"></i>
        <h3>No posts yet</h3>
        <p>Be the first to ask for notes or share an exam update!</p>
      </div>
    `;
    return;
  }

  const resourceOptionsHTML = resources
    .map(r => `<option value="${r.id}">${escapeHTML(r.title)} (${escapeHTML(r.semester || "Sem 1")})</option>`)
    .join("");

  noticeFeedList.innerHTML = notices.map(item => {
    const isOwner = currentUser && currentUser.id === item.user_id;
    const initial = (item.author_name || "S")[0].toUpperCase();
    const timeStr = new Date(item.created_at).toLocaleString("en-US", {
      month: "short", day: "numeric", hour: "numeric", minute: "2-digit"
    });

    const replies = noticeReplies.filter(r => r.notice_id === item.id);
    const isReplyOpen = openReplyBoxes.has(item.id);
    const defaultReplyName = noticeAuthorInput.value.trim() || (currentUser ? currentUser.email.split("@")[0] : "");

    const repliesHTML = replies.map(rep => {
      const isRepOwner = currentUser && currentUser.id === rep.user_id;
      const linkedNote = rep.linked_resource_id
        ? resources.find(r => r.id === rep.linked_resource_id)
        : null;

      return `
        <div class="reply-item">
          <div class="reply-head">
            <strong>${escapeHTML(rep.author_name)}</strong>
            <div>
              <span class="post-time">${new Date(rep.created_at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</span>
              ${
                isRepOwner
                  ? `<button type="button" class="post-delete-btn" onclick="deleteReply(${rep.id})" title="Delete reply"><i class="fa-solid fa-trash"></i></button>`
                  : ""
              }
            </div>
          </div>
          <p class="post-text">${escapeHTML(rep.content)}</p>
          ${
            linkedNote
              ? `<button type="button" class="linked-note-chip" onclick="openLinkedResource(${linkedNote.id})">
                   <span><i class="fa-solid fa-file-circle-check"></i> ${escapeHTML(linkedNote.title)} (${escapeHTML(linkedNote.semester || "Sem 1")})</span>
                   <span>Open <i class="fa-solid fa-arrow-up-right-from-square"></i></span>
                 </button>`
              : ""
          }
        </div>
      `;
    }).join("");

    return `
      <article class="post-card">
        <div class="post-main-row">
          <div class="post-avatar">${escapeHTML(initial)}</div>
          <div class="post-body">
            <div class="post-header">
              <div class="post-author-line">
                <strong>${escapeHTML(item.author_name)}</strong>
                <span class="post-tag ${item.tag === "Exam Update" ? "exam" : ""}">${escapeHTML(item.tag)}</span>
                <span class="post-time">• ${timeStr}</span>
              </div>
              ${
                isOwner
                  ? `<button type="button" class="post-delete-btn" onclick="deleteNotice(${item.id})" title="Delete post">
                       <i class="fa-solid fa-trash"></i>
                     </button>`
                  : ""
              }
            </div>
            <p class="post-text">${escapeHTML(item.content)}</p>
            <div class="post-actions-bar">
              <button type="button" class="reply-toggle-btn" onclick="toggleReplyBox(${item.id})">
                <i class="fa-regular fa-comment-dots"></i> Reply (${replies.length})
              </button>
            </div>
          </div>
        </div>

        ${
          replies.length > 0 || isReplyOpen
            ? `<div class="replies-wrapper">
                 ${repliesHTML}
                 ${
                   isReplyOpen
                     ? `<div class="reply-form-box">
                          <div class="reply-form-row">
                            <input type="text" id="replyAuthor-${item.id}" value="${escapeHTML(defaultReplyName)}" placeholder="Your Name" maxlength="40" />
                            <select id="replyLink-${item.id}" aria-label="Attach NoteVault resource">
                              <option value="">Attach a Note (Optional)...</option>
                              ${resourceOptionsHTML}
                            </select>
                          </div>
                          <div class="reply-submit-row">
                            <input type="text" id="replyText-${item.id}" placeholder="Write a reply or note link..." maxlength="280" />
                            <button type="button" class="btn-primary" onclick="submitReply(${item.id}, this)">Reply</button>
                          </div>
                        </div>`
                     : ""
                 }
               </div>`
            : ""
        }
      </article>
    `;
  }).join("");
}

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
        showToast(`New upload: <strong>${escapeHTML(payload.new.title)}</strong>`);
      }
    } else if (payload.eventType === "UPDATE") {
      const idx = resources.findIndex(r => r.id === payload.new.id);
      if (idx !== -1) {
        const oldItem = resources[idx];
        resources[idx] = payload.new;

        if (
          oldItem.title === payload.new.title &&
          oldItem.subject === payload.new.subject &&
          oldItem.category === payload.new.category &&
          oldItem.semester === payload.new.semester &&
          oldItem.course_code === payload.new.course_code &&
          oldItem.description === payload.new.description
        ) {
          const btn = document.querySelector(`.upvote-chip[data-upvote-id="${payload.new.id}"]`);
          if (btn) btn.querySelector("span").textContent = payload.new.upvotes || 0;
          const dlEl = document.querySelector(`[data-dl-id="${payload.new.id}"]`);
          if (dlEl) dlEl.textContent = `${(payload.new.downloads || 0).toLocaleString()} dl`;
        } else {
          renderAll(true);
        }
      }
    } else if (payload.eventType === "DELETE") {
      resources = resources.filter(r => r.id !== payload.old.id);
      renderAll(true);
    }
  })
  .subscribe();

supabaseClient
  .channel("public:notices")
  .on("postgres_changes", { event: "*", schema: "public", table: "notices" }, (payload) => {
    if (payload.eventType === "INSERT") {
      if (!notices.some(n => n.id === payload.new.id)) {
        notices.unshift(payload.new);
        if (activeView === "feed") {
          renderNotices();
        } else {
          feedUnreadDot.style.display = "inline-block";
          showToast(`<strong>${escapeHTML(payload.new.author_name)}</strong> posted in Community`);
        }
      }
    } else if (payload.eventType === "DELETE") {
      notices = notices.filter(n => n.id !== payload.old.id);
      renderNotices();
    }
  })
  .subscribe();

supabaseClient
  .channel("public:notice_replies")
  .on("postgres_changes", { event: "*", schema: "public", table: "notice_replies" }, (payload) => {
    if (payload.eventType === "INSERT") {
      if (!noticeReplies.some(r => r.id === payload.new.id)) {
        noticeReplies.push(payload.new);
        if (activeView === "feed") renderNotices();
      }
    } else if (payload.eventType === "DELETE") {
      noticeReplies = noticeReplies.filter(r => r.id !== payload.old.id);
      if (activeView === "feed") renderNotices();
    }
  })
  .subscribe();

// --- PWA INSTALL BUTTON ---
let deferredInstallPrompt = null;
const installAppBtn = document.getElementById("installAppBtn");
const isStandalone =
  window.matchMedia("(display-mode: standalone)").matches ||
  window.navigator.standalone === true ||
  document.referrer.includes("android-app://");
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;

if (installAppBtn && !isStandalone) {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    installAppBtn.style.display = "inline-flex";
  });

  if (isIOS) {
    installAppBtn.style.display = "inline-flex";
  }

  installAppBtn.addEventListener("click", async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const { outcome } = await deferredInstallPrompt.userChoice;
      if (outcome === "accepted") installAppBtn.style.display = "none";
      deferredInstallPrompt = null;
    } else if (isIOS) {
      alert("To install NoteVault:\n1. Tap Share in Safari.\n2. Tap 'Add to Home Screen'.");
    }
  });

  window.addEventListener("appinstalled", () => {
    installAppBtn.style.display = "none";
    deferredInstallPrompt = null;
  });
}

// Start
fetchResources();
fetchNotices();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").then(reg => reg.update()).catch(() => {});
  });
}
