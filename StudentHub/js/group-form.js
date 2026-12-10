let editingId = null;

function updateEditorType() {
    const type = byId("meeting-type").value;
    const isStudy = type === "study";
    fillOptions(byId("meeting-category"), CATEGORIES[type], "בחירת קטגוריה");
    clearFieldStatus(byId("meeting-category"));
    byId("academic-fields").hidden = !isStudy;
    for (const id of ["meeting-department", "meeting-course"]) {
        byId(id).disabled = !isStudy;
        byId(id).required = isStudy;
        clearFieldStatus(byId(id));
    }
}

function openGroupEditor(id) {
    const group = findGroup(loadData().groups, id);
    if (id !== null && (!group || group.organizer !== groupUser || hasEnded(group, Date.now()))) {
        announceGroup("רק מארגן או מארגנת הקבוצה יכולים לערוך אותה.", "error");
        return;
    }
    editingId = id;
    byId("group-form").reset();
    for (const field of byId("group-form").querySelectorAll("input, select, textarea")) clearFieldStatus(field);
    showNotice("group-form-error", "", "error");

    if (group) {
        byId("dialog-title").textContent = "עריכת קבוצה";
        byId("save-group").textContent = "שמירת שינויים";
        byId("meeting-type").value = group.type;
        byId("meeting-department").value = group.department;
    } else {
        byId("dialog-title").textContent = "יצירת קבוצה חדשה";
        byId("save-group").textContent = "יצירת קבוצה";
        byId("meeting-type").value = "study";
        byId("meeting-department").value = "";
    }
    updateEditorType();

    if (group) {
        for (const key of ["name", "category", "course", "description", "location", "capacity", "date", "start", "end"]) {
            byId("meeting-" + key).value = group[key];
        }
    }
    // The native dialog handles keyboard focus and Escape.
    byId("group-dialog").showModal();
}

// Collect form values into a group object, excluding academic fields for social meetings.
function readGroupForm() {
    const group = {};
    for (const key of ["name", "type", "category", "department", "course", "description", "location", "date", "start", "end"]) {
        group[key] = byId("meeting-" + key).value.trim();
    }
    // valueAsNumber returns NaN for an empty or invalid number input.
    group.capacity = byId("meeting-capacity").valueAsNumber;
    if (group.type === "social") {
        group.department = "";
        group.course = "";
    }
    return group;
}

// Validate capacity, meeting times and scheduling conflicts before saving.
function validateGroup(candidate, existing, groups, userId) {
    if (!candidate.name || !candidate.description || !candidate.location) {
        return "יש למלא שם קבוצה, תיאור ומקום מפגש.";
    }
    if (!CATEGORIES[candidate.type] || !CATEGORIES[candidate.type].includes(candidate.category)) {
        return "בחרו סוג פעילות וקטגוריה שמתאימה לו.";
    }
    if (candidate.type === "study") {
        if (!DEPARTMENTS.includes(candidate.department) || !candidate.course.trim()) {
            return "בחרו מחלקה והזינו את שם הקורס.";
        }
    }
    // Whole numbers have no remainder after dividing by 1. Limit capacity to 255, including the organizer.
    if (candidate.capacity % 1 !== 0 || candidate.capacity < 2 ||
        candidate.capacity > 255) {
        return "מספר המשתתפים המרבי צריך להיות מספר שלם בין 2 ל־255.";
    }
    if (existing && candidate.capacity < existing.members.length) {
        return "מספר המשתתפים המרבי לא יכול להיות קטן ממספר המשתתפים שכבר בקבוצה (" +
            existing.members.length + ").";
    }

    const start = meetingTime(candidate.date, candidate.start);
    const end = meetingTime(candidate.date, candidate.end);
    // A missing or invalid date or time produces NaN instead of a usable timestamp.
    if (!Number.isFinite(start) || !Number.isFinite(end)) return "בחרו תאריך ושעות מפגש תקינים.";
    if (end <= start) return "שעת הסיום צריכה להיות מאוחרת משעת ההתחלה.";

    const sameTime = existing && candidate.date === existing.date &&
        candidate.start === existing.start && candidate.end === existing.end;
    const now = Date.now();
    if (start <= now && !sameTime) return "יש לבחור מועד התחלה בעתיד.";

    const excludedId = existing ? existing.id : null;
    const members = existing ? existing.members : [userId];
    // Editing a meeting must not create a conflict for any current member.
    for (const memberId of members) {
        const overlap = findOverlap(candidate, groups, memberId, now, excludedId);
        if (overlap) return "המועד חופף למפגש אחר של אחד המשתתפים. בחרו שעה אחרת.";
    }
    return "";
}

// Check individual fields while typing; cross-group conflicts are checked separately.
function groupFieldError(field) {
    if (field.disabled) return "";
    if (field.required && !field.value.trim()) return "יש למלא שדה זה.";
    if (field.id === "meeting-capacity") {
        const capacity = field.valueAsNumber;
        if (capacity % 1 !== 0 || capacity < 2 || capacity > 255)
            return "יש להזין מספר שלם בין 2 ל־255.";
        const existing = findGroup(loadData().groups, editingId);
        if (existing && capacity < existing.members.length) return "הקיבולת קטנה ממספר המשתתפים הקיים.";
    }
    if (field.id === "meeting-date" || field.id === "meeting-start" || field.id === "meeting-end") {
        const date = byId("meeting-date").value;
        const start = byId("meeting-start").value;
        const end = byId("meeting-end").value;
        const existing = findGroup(loadData().groups, editingId);
        const sameTime = existing && date === existing.date && start === existing.start && end === existing.end;
        if (field.id !== "meeting-end" && date && start && !sameTime && meetingTime(date, start) <= Date.now())
            return "יש לבחור מועד התחלה בעתיד.";
        if (field.id === "meeting-end" && start && end && end <= start) return "שעת הסיום חייבת להיות אחרי שעת ההתחלה.";
    }
    if (!field.validity.valid) return "הערך שהוזן אינו תקין.";
    return "";
}

function validateGroupFields() {
    let valid = true;
    for (const field of byId("group-form").querySelectorAll("input, select, textarea")) {
        if (field.disabled) continue;
        const error = groupFieldError(field);
        showFieldStatus(field, error);
        if (error) valid = false;
    }
    return valid;
}

// Recheck related date/time inputs when one of them changes.
function updateGroupFieldStatus(event) {
    const field = event.target;
    if (!field.required || field.disabled) return;
    showFieldStatus(field, groupFieldError(field));
    if (field.id === "meeting-date" || field.id === "meeting-start" || field.id === "meeting-end") {
        for (const id of ["meeting-date", "meeting-start", "meeting-end"]) {
            const related = byId(id);
            if (related.value) showFieldStatus(related, groupFieldError(related));
        }
    }
    showNotice("group-form-error", "", "error");
    // When all required values are filled, also check overlap and other group rules.
    for (const input of byId("group-form").querySelectorAll("[required]")) {
        if (!input.disabled && !input.value.trim()) return;
    }
    const data = loadData();
    const error = validateGroup(readGroupForm(), findGroup(data.groups, editingId), data.groups, groupUser);
    showNotice("group-form-error", error, "error");
}

function saveGroupForm(event) {
    event.preventDefault();
    const data = loadData();
    const existing = findGroup(data.groups, editingId);
    if (editingId !== null && (!existing || existing.organizer !== groupUser || hasEnded(existing, Date.now()))) {
        showNotice("group-form-error", "אין הרשאה לערוך את הקבוצה הזאת.", "error");
        return;
    }

    if (!validateGroupFields()) {
        showNotice("group-form-error", "יש לתקן את השדות המסומנים.", "error");
        return;
    }
    const candidate = readGroupForm();
    const error = validateGroup(candidate, existing, data.groups, groupUser);
    if (error) {
        showNotice("group-form-error", error, "error");
        return;
    }

    if (existing) {
        // Only fields from the form change. Membership, history and the ID are retained.
        for (const key in candidate) existing[key] = candidate[key];
    } else {
        candidate.id = data.nextGroupId;
        data.nextGroupId++;
        candidate.organizer = groupUser;
        candidate.members = [groupUser];
        candidate.messages = [];
        data.groups.push(candidate);
    }

    saveData(data);
    byId("group-dialog").close();
    if (existing) {
        renderGroups();
        announceGroup("השינויים בקבוצה נשמרו.", "success");
    } else {
        byId("filter-type").value = "";
        byId("filter-status").value = "";
        renderGroups();
        announceGroup("הקבוצה נוצרה ונוספה גם לעמוד ״הקבוצות שלי״.", "success");
    }
}

function changeCapacity(direction) {
    const input = byId("meeting-capacity");
    let value = input.valueAsNumber;
    if (!Number.isFinite(value) || value < 2) {
        value = 2;
    } else {
        value = Math.floor(value) + direction;
    }
    if (value < 2) value = 2;
    if (value > 255) value = 255;
    input.value = value;
    updateGroupFieldStatus({ target: input });
}

function closeGroupEditor() {
    byId("group-dialog").close();
}

if (groupUser && byId("group-form")) {
    fillOptions(byId("meeting-department"), DEPARTMENTS, "בחירת מחלקה");
    byId("meeting-type").addEventListener("change", updateEditorType);
    byId("capacity-up").addEventListener("click", function () {
        changeCapacity(1);
    });
    byId("capacity-down").addEventListener("click", function () {
        changeCapacity(-1);
    });
    byId("group-form").addEventListener("input", updateGroupFieldStatus);
    byId("group-form").addEventListener("change", updateGroupFieldStatus);
    byId("group-form").addEventListener("submit", saveGroupForm);
    byId("close-dialog").addEventListener("click", closeGroupEditor);
    byId("cancel-group").addEventListener("click", closeGroupEditor);
    if (new URLSearchParams(window.location.search).get("create") === "1") {
        window.history.replaceState(null, "", "index.html");
        openGroupEditor(null);
    }
}
