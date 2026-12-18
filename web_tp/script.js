const STORAGE_KEYS = {
    user: "tp_current_user",
    applications: "tp_student_applications",
    registeredTeachers: "tp_registered_teachers"
};

let pendingPageTarget = null;

// --- INITIALIZATION ---
document.addEventListener("DOMContentLoaded", () => {
    removeArpit();
    renderSavedUser();
    restoreRegisteredTeachers();
    setupFallbackImages();
    activatePageView("home");

    const continueBtn = document.getElementById("continueToPageBtn");
    if (continueBtn) {
        continueBtn.addEventListener("click", () => {
            const target = pendingPageTarget || "home";
            pendingPageTarget = null;
            hideAdModal();
            activatePageView(target);
        });
    }

    if (!getSavedUser()) {
        openAuthModal();
    }
});

// --- REMOVE ARPIT ---
function removeArpit() {
    const key = STORAGE_KEYS.registeredTeachers;

    try {
        let teachers = JSON.parse(localStorage.getItem(key) || "[]");
        teachers = teachers.filter(teacher => {
            return String(teacher.name || "").trim().toLowerCase() !== "arpit";
        });
        localStorage.setItem(key, JSON.stringify(teachers));
    } catch (error) {
        console.error("Teacher removal error:", error);
    }

    const select = document.getElementById("teacher");
    if (select) {
        Array.from(select.options).forEach(opt => {
            if (opt.value.trim().toLowerCase() === "arpit") {
                opt.remove();
            }
        });
    }
}

// --- AUTH MODAL ---
function openAuthModal() {
    const modal = document.getElementById("authModal");
    if (modal) modal.classList.remove("hidden");
}

function closeAuthModal() {
    const modal = document.getElementById("authModal");
    if (modal) modal.classList.add("hidden");
}

function handleAuthSubmit(event) {
    event.preventDefault();

    const name = document.getElementById("authName").value.trim();
    const email = document.getElementById("authEmail").value.trim();
    const role = document.getElementById("authRole").value;

    if (!name || !email || !role) return;

    const user = { name, email, role };
    safeStorageSet(STORAGE_KEYS.user, JSON.stringify(user));

    renderSavedUser();
    closeAuthModal();
    event.target.reset();
}

function getSavedUser() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.user));
    } catch {
        return null;
    }
}

function renderSavedUser() {
    const badge = document.getElementById("userBadge");
    if (!badge) return;

    const user = getSavedUser();
    if (!user) {
        badge.classList.add("hidden");
        badge.innerHTML = "";
        return;
    }

    badge.classList.remove("hidden");
    badge.innerHTML = `
        <span>Signed in as <strong>${escapeHtml(user.name)}</strong>
        (${escapeHtml(user.role)})</span>
        <button type="button" class="logout-link" onclick="logoutUser()">Sign out</button>
    `;
}

function logoutUser() {
    localStorage.removeItem(STORAGE_KEYS.user);
    renderSavedUser();
    openAuthModal();
}

// --- NAVIGATION ---
function navigateToPage(pageId, event) {
    if (event) event.preventDefault();

    const currentActive =
        document.querySelector(".nav-link.active")?.dataset.page || "home";

    if (pageId !== "home" && pageId !== currentActive) {
        pendingPageTarget = pageId;
        showAdModal();
        return;
    }

    activatePageView(pageId);
}

function activatePageView(pageId) {
    const sections = document.querySelectorAll(".page-view");

    sections.forEach(section => {
        if (pageId === "home") {
            const showOnHome = section.id === "home" || section.id === "teachers";
            section.classList.toggle("hidden", !showOnHome);
            section.classList.toggle("active-view", showOnHome);
        } else {
            const isTarget = section.id === pageId;
            section.classList.toggle("hidden", !isTarget);
            section.classList.toggle("active-view", isTarget);
        }
    });

    document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.toggle("active", link.dataset.page === pageId);
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
}

function showAdModal() {
    const adModal = document.getElementById("adModal");
    if (adModal) adModal.classList.remove("hidden");
}

function hideAdModal() {
    const adModal = document.getElementById("adModal");
    if (adModal) adModal.classList.add("hidden");
}

// --- SEARCH TEACHERS ---
function searchTeachers() {
    const query = (document.getElementById("search")?.value || "").trim().toLowerCase();
    const cards = document.querySelectorAll("#teacherList .card");
    let visibleCount = 0;

    cards.forEach(card => {
        const text = card.textContent.toLowerCase();
        const matches = !query || text.includes(query);
        card.style.display = matches ? "" : "none";
        if (matches) visibleCount++;
    });

    let emptyMsg = document.getElementById("noTeachersFound");
    if (visibleCount === 0) {
        if (!emptyMsg) {
            emptyMsg = document.createElement("div");
            emptyMsg.id = "noTeachersFound";
            emptyMsg.className = "empty-state";
            emptyMsg.textContent = "No matching teachers found. Try another subject, class, name, or location.";
            document.getElementById("teacherList")?.appendChild(emptyMsg);
        }
    } else if (emptyMsg) {
        emptyMsg.remove();
    }
}

// --- APPLY FOR A TEACHER ---
function selectTeacher(teacherName) {
    activatePageView("apply");

    const select = document.getElementById("teacher");
    if (select) {
        addTeacherOption(teacherName);
        select.value = teacherName;
    }

    const studentInput = document.getElementById("student");
    if (studentInput) studentInput.focus();
}

function applyTeacher(event) {
    event.preventDefault();

    const application = {
        student: document.getElementById("student").value.trim(),
        phone: document.getElementById("phone").value.trim(),
        location: document.getElementById("location").value.trim(),
        teacher: document.getElementById("teacher").value,
        classLevel: document.getElementById("class").value,
        subject: document.getElementById("subject").value.trim(),
        message: document.getElementById("message").value.trim(),
        submittedAt: new Date().toISOString()
    };

    const existing = JSON.parse(localStorage.getItem(STORAGE_KEYS.applications) || "[]");
    existing.push(application);
    safeStorageSet(STORAGE_KEYS.applications, JSON.stringify(existing));

    alert(`Application submitted for ${application.teacher}! We will contact you on ${application.phone}.`);
    event.target.reset();
}

// --- TEACHER REGISTRATION ---
function registerTeacher(event) {
    event.preventDefault();

    const fileInput = document.getElementById("teacherPhoto");
    const file = fileInput?.files?.[0];

    const saveWithPhoto = (photoDataUrl) => {
        const teacher = {
            name: document.getElementById("tname").value.trim(),
            qualification: document.getElementById("qualification").value.trim(),
            subject: document.getElementById("tsubject").value.trim(),
            classes: document.getElementById("tclasses").value.trim(),
            experience: document.getElementById("experience").value.trim(),
            location: document.getElementById("tlocation").value.trim(),
            fees: document.getElementById("fees").value.trim(),
            phone: document.getElementById("tphone").value.trim(),
            details: document.getElementById("tdetails").value.trim(),
            photo: photoDataUrl || ""
        };

        const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.registeredTeachers) || "[]");
        saved.push(teacher);

        const stored = safeStorageSet(STORAGE_KEYS.registeredTeachers, JSON.stringify(saved));
        if (!stored && teacher.photo) {
            teacher.photo = "";
            saved[saved.length - 1] = teacher;
            safeStorageSet(STORAGE_KEYS.registeredTeachers, JSON.stringify(saved));
            alert("Image was too large to save locally, so your profile was added with a default photo.");
        } else {
            alert(`Thank you, ${teacher.name}! Your profile has been added to All Teachers.`);
        }

        appendTeacherCard(teacher);
        addTeacherOption(teacher.name);

        event.target.reset();
        activatePageView("teachers");
    };

    if (file) {
        const reader = new FileReader();
        reader.onload = () => saveWithPhoto(reader.result);
        reader.readAsDataURL(file);
    } else {
        saveWithPhoto("");
    }
}

// --- RESTORE REGISTERED TEACHERS ---
function restoreRegisteredTeachers() {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.registeredTeachers) || "[]");
    saved.forEach(teacher => {
        appendTeacherCard(teacher);
        addTeacherOption(teacher.name);
    });
}

// --- APPEND TEACHER CARD ---
function appendTeacherCard(teacher) {
    const list = document.getElementById("teacherList");
    if (!list) return;

    const fallbackImg = document.querySelector(".main-logo")?.src || "";
    const imgSrc = teacher.photo || fallbackImg;

    const card = document.createElement("div");
    card.className = "card";

    card.innerHTML = `
        <img src="${escapeAttr(imgSrc)}"
             alt="${escapeAttr(teacher.name)} Teacher"
             class="teacher-image">
        <h3>${escapeHtml(teacher.name)}</h3>
        <p><b>Qualification:</b> ${escapeHtml(teacher.qualification)}</p>
        <p><b>Subject:</b> ${escapeHtml(teacher.subject)}</p>
        <p><b>Classes:</b> ${escapeHtml(teacher.classes)}</p>
        <p><b>Experience:</b> ${escapeHtml(teacher.experience)}</p>
        <p><b>Location:</b> ${escapeHtml(teacher.location)}</p>
        <p><b>Fees:</b> &#8377;${escapeHtml(teacher.fees)} / Month</p>
        ${teacher.details ? `<p><b>About:</b> ${escapeHtml(teacher.details)}</p>` : ""}
        <button type="button" onclick="selectTeacher('${escapeJsSingle(teacher.name)}')">
            Apply Now
        </button>
    `;

    attachFallbackToCardImage(card.querySelector("img"));
    list.appendChild(card);
}

// --- ADD TEACHER TO STUDENT FORM ---
function addTeacherOption(teacherName) {
    const select = document.getElementById("teacher");
    if (!select) return;

    const exists = Array.from(select.options).some(opt => opt.value === teacherName);
    if (!exists) {
        const opt = document.createElement("option");
        opt.value = teacherName;
        opt.textContent = teacherName;
        select.appendChild(opt);
    }
}

// --- IMAGE FALLBACK ---
function setupFallbackImages() {
    document.querySelectorAll("img").forEach(img => attachFallbackToCardImage(img));
}

function applySvgFallback(img) {
    if (!img || img.dataset.fallbackApplied) return;
    img.dataset.fallbackApplied = "true";

    const svg = encodeURIComponent(`
        <svg xmlns="http://www.w3.org/2000/svg" width="400" height="240" viewBox="0 0 400 240">
            <rect width="400" height="240" fill="#e2e8f0"/>
            <circle cx="200" cy="95" r="42" fill="#94a3b8"/>
            <path d="M120 205c0-42 36-70 80-70s80 28 80 70" fill="#94a3b8"/>
        </svg>
    `);

    img.src = `data:image/svg+xml,${svg}`;
}

function attachFallbackToCardImage(img) {
    if (!img) return;
    if (img.complete && img.naturalWidth === 0) {
        applySvgFallback(img);
    } else {
        img.addEventListener("error", () => applySvgFallback(img), { once: true });
    }
}

// --- HELPERS ---
function safeStorageSet(key, value) {
    try {
        localStorage.setItem(key, value);
        return true;
    } catch (error) {
        console.warn(`Failed to save ${key} to localStorage:`, error);
        return false;
    }
}

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function escapeAttr(value) {
    return String(value ?? "").replace(/"/g, "&quot;");
}

function escapeJsSingle(value) {
    return String(value ?? "")
        .replace(/\\/g, "\\\\")
        .replace(/'/g, "\\'");
}