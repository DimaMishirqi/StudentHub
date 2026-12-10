const groupUser = startProtectedPage();
const isDiscovery = document.body.dataset.page === "discovery";
let participantGroupId = null;
let lastGroupsRender = 0;

function fillOptions(select, options, placeholder) {
    const previousValue = select.value;
    select.textContent = "";
    // Option creates a select entry from its display text and value.
    select.append(new Option(placeholder, ""));
    for (const option of options) {
        select.append(new Option(option, option));
    }
    if (options.includes(previousValue)) select.value = previousValue;
}

function updateDiscoveryFilters() {
    const type = byId("filter-type").value;
    const department = byId("filter-department");
    let categories = CATEGORIES[type];

    if (!categories) {
        categories = CATEGORIES.study.concat(CATEGORIES.social.slice(0, -1));
    }
    fillOptions(byId("filter-category"), categories, "כל הקטגוריות");

    department.disabled = type === "social";
    if (department.disabled) {
        department.value = "";
    }

}

function readFilters() {
    const filters = { type: byId("filter-type").value };
    if (isDiscovery) {
        filters.query = byId("group-search").value.trim().toLowerCase();
        filters.category = byId("filter-category").value;
        filters.department = byId("filter-department").value;
        filters.date = byId("filter-date").value;
        filters.sort = byId("filter-sort").value;
    } else {
        filters.status = byId("filter-status").value;
    }
    return filters;
}

// Check whether a group satisfies every selected filter.
function matchesFilters(group, filters, now) {
    if (filters.type && group.type !== filters.type) return false;

    if (isDiscovery) {
        if (hasEnded(group, now)) return false;
        const inName = group.name.toLowerCase().includes(filters.query);
        const inCourse = group.course.toLowerCase().includes(filters.query);
        if (!inName && !inCourse) return false;
        if (filters.category && group.category !== filters.category) return false;
        if (filters.department && group.department !== filters.department) return false;
        if (filters.date && group.date !== filters.date) return false;
    } else {
        const status = hasEnded(group, now) ? "completed" : "active";
        if (filters.status && status !== filters.status) return false;
    }
    return true;
}

function meetingPriority(group, now) {
    if (isDiscovery) {
        if (currentMember(group, groupUser)) return 2;
        if (group.members.length >= group.capacity) return 1;
        return 0;
    }
    if (hasEnded(group, now)) return 2;
    return 0;
}

function sortGroups(groups, order, now) {
    // A negative result tells sort to place the first meeting before the second.
    groups.sort(function (first, second) {
        const priority = meetingPriority(first, now) - meetingPriority(second, now);
        if (priority !== 0) return priority;

        const difference = meetingTime(first.date, first.start) - meetingTime(second.date, second.start);
        if (order === "far") return -difference;
        return difference;
    });
}

function icon(name) {
    const img = element("img", "icon");
    img.src = "images/" + name + ".png";
    img.alt = "";
    return img;
}

function detail(iconName, value) {
    const row = element("li");
    row.append(icon(iconName), element("span", "", value));
    return row;
}

function action(label, group, className, onClick) {
    const button = element("button", "button " + className, label);
    button.type = "button";
    // Each card's click passes its own group ID to the selected action.
    button.addEventListener("click", function () {
        onClick(group.id);
    });
    return button;
}

function cardActions(group, ended, full) {
    const actions = element("div", "card-actions");
    const organizer = group.organizer === groupUser;
    const member = currentMember(group, groupUser);
    if (!isDiscovery) {
        if (ended) actions.append(element("span", "status ended", "הסתיים"));
        else actions.append(element("span", "status active", "פעיל"));
    }

    if (!isDiscovery && member) {
        const label = organizer && !ended ? "ניהול משתתפים" : "משתתפים";
        actions.append(action(label, group, "secondary", openParticipants));
    }
    if (member) {
        if (isDiscovery) {
            actions.append(element("span", "button membership-label", "כבר הצטרפת לקבוצה"));
            return actions;
        }
        if (!ended) {
            const chat = element("a", "button secondary", "צ׳אט הקבוצה");
            chat.href = "chat.html?id=" + group.id;
            actions.append(chat);
        }
        if (!isDiscovery && organizer && !ended) {
            actions.append(action("מחיקת קבוצה", group, "quiet outlined-danger", deleteGroup));
        } else if (!isDiscovery && !organizer && !ended) {
            actions.append(action("עזיבת קבוצה", group, "quiet outlined-danger", leaveGroup));
        }
    } else if (isDiscovery) {
        const button = action("הצטרפות לקבוצה", group, "primary", joinGroup);
        if (ended || full) {
            button.disabled = true;
            button.textContent = ended ? "ההרשמה נסגרה" : "הקבוצה מלאה";
        }
        actions.append(button);
    }
    return actions;
}

// Build a group card and its available actions using the current meeting status.
function createCard(group, people, now) {
    const card = element("article", "group-card");
    const ended = hasEnded(group, now);
    if (ended) card.classList.add("ended-card");
    const overview = element("div", "card-overview");

    const text = element("div", "card-text");
    const tags = element("div", "tags");
    tags.append(element("span", "tag type " + group.type, TYPES[group.type]),
        element("span", "tag", group.category));
    text.append(tags, element("h3", "", group.name));
    text.append(element("p", "description", group.description));
    if (group.course) {
        text.append(element("p", "academic-line", group.course + " · " + group.department));
    }
    overview.append(text);

    const details = element("ul", "card-details");
    const meeting = detail("calendar", displayDate(group.date) + " · ");
    const hours = element("bdi", "", group.start + "–" + group.end);
    hours.dir = "ltr";
    meeting.lastChild.append(hours);
    details.append(meeting, detail("pin", group.location),
        detail("person", "מארגן/ת: " + people[group.organizer].name));

    const occupancy = detail("groups", group.members.length + " מתוך " + group.capacity + " משתתפים");
    let full = false;
    if (!ended) {
        const places = group.capacity - group.members.length;
        full = places < 1;
        if (places > 0) occupancy.lastChild.append(element("small", "places", places + " מקומות פנויים"));
        else occupancy.lastChild.append(element("small", "places full", "אין מקומות פנויים"));
    }
    details.append(occupancy);

    card.append(overview, details, cardActions(group, ended, full));
    if (!isDiscovery && group.organizer === groupUser && !ended) {
        const management = element("div", "card-actions card-management");
        management.append(action("עריכת קבוצה", group, "secondary", function (id) {
            openGroupEditor(id);
        }));
        card.append(management);
    }
    return card;
}

function renderList(listId, countId, groups, people, now, emptyMessage) {
    const list = byId(listId);
    list.textContent = "";
    byId(countId).textContent = groups.length === 1 ? "קבוצה אחת" : groups.length + " קבוצות";
    for (const group of groups) list.append(createCard(group, people, now));

    if (groups.length === 0) {
        const empty = element("div", "empty-state");
        empty.append(icon(isDiscovery ? "search" : "groups"), element("p", "", emptyMessage));
        list.append(empty);
    }
}

// Filter and sort saved groups, then rebuild the appropriate lists.
function renderGroups() {
    const data = loadData();
    const now = Date.now();
    lastGroupsRender = now;
    const filters = readFilters();
    const results = [];
    const organized = [];
    const joined = [];

    sortGroups(data.groups, filters.sort, now);
    for (const group of data.groups) {
        if (!matchesFilters(group, filters, now)) continue;
        if (isDiscovery) results.push(group);
        else if (group.organizer === groupUser) organized.push(group);
        else if (currentMember(group, groupUser)) joined.push(group);
    }

    if (isDiscovery) {
        renderList("result-list", "result-count", results, data.people, now,
            "לא נמצאו קבוצות מתאימות. נסו לשנות את החיפוש או לאפס את המסננים.");
    } else {
        const hasFilter = filters.type || filters.status;
        renderList("organized-list", "organized-count", organized, data.people, now,
            hasFilter ? "אין קבוצות שיצרתם שמתאימות לסינון." : "עדיין לא יצרתם קבוצות.");
        renderList("joined-list", "joined-count", joined, data.people, now,
            hasFilter ? "אין קבוצות שהצטרפתם אליהן ומתאימות לסינון." : "עדיין לא הצטרפתם לקבוצות.");
    }
}

function announceGroup(message, type) {
    showNotice("group-notice", message, type);
}

// Recheck capacity, membership and schedule before joining.
function joinGroup(id) {
    const data = loadData();
    const group = findGroup(data.groups, id);
    const now = Date.now();
    let error = "";

    if (!group || hasEnded(group, now)) error = "המפגש הזה כבר אינו פתוח להצטרפות.";
    else if (group.organizer === groupUser) error = "אתם כבר מארגנים את הקבוצה הזאת.";
    else if (currentMember(group, groupUser)) error = "אתם כבר חברים בקבוצה הזאת.";
    else if (group.members.length >= group.capacity) error = "הקבוצה מלאה ואין בה מקומות פנויים.";
    else {
        const overlap = findOverlap(group, data.groups, groupUser, now, group.id);
        if (overlap) error = "לא ניתן להצטרף. המועד חופף למפגש ״" + overlap.name + "״.";
    }

    if (error) {
        renderGroups();
        announceGroup(error, "error");
        return;
    }

    group.members.push(groupUser);
    saveData(data);
    renderGroups();
    announceGroup("הצטרפתם לקבוצה. אפשר למצוא אותה גם בעמוד ״הקבוצות שלי״.", "success");
}

function leaveGroup(id) {
    if (!window.confirm("לעזוב את הקבוצה? יתפנה מקום ותאבדו את הגישה לדיון.")) return;

    const data = loadData();
    const group = findGroup(data.groups, id);
    if (!group || hasEnded(group, Date.now()) || group.organizer === groupUser || !currentMember(group, groupUser)) {
        announceGroup("לא ניתן לעזוב את הקבוצה.", "error");
        return;
    }

    group.members.splice(group.members.indexOf(groupUser), 1);
    saveData(data);
    renderGroups();
    announceGroup("עזבתם את הקבוצה. מספר המקומות הפנויים עודכן.", "success");
}

function deleteGroup(id) {
    if (!window.confirm("למחוק את הקבוצה ואת הדיון שלה עבור כל המשתתפים? אי אפשר לבטל את המחיקה.")) return;

    const data = loadData();
    const group = findGroup(data.groups, id);
    if (!group || hasEnded(group, Date.now()) || group.organizer !== groupUser) {
        renderGroups();
        announceGroup("רק מארגן או מארגנת הקבוצה יכולים למחוק אותה.", "error");
        return;
    }

    // Membership and messages are part of the group record and are removed with it.
    data.groups.splice(data.groups.indexOf(group), 1);
    saveData(data);
    renderGroups();
    announceGroup("הקבוצה ״" + group.name + "״ נמחקה.", "success");
}

// Show members and allow removal only for the organizer of an active meeting.
function renderParticipants() {
    const data = loadData();
    const group = findGroup(data.groups, participantGroupId);
    if (!group || !currentMember(group, groupUser)) {
        byId("participants-dialog").close();
        announceGroup("רשימת המשתתפים זמינה לחברי הקבוצה בלבד.", "error");
        return false;
    }

    const canManage = group.organizer === groupUser && !hasEnded(group, Date.now());
    byId("participants-title").textContent = canManage ? "ניהול משתתפים" : "משתתפים";
    byId("participants-summary").textContent = group.name + " · " + group.members.length +
        " מתוך " + group.capacity + " משתתפים";
    const list = byId("participant-list");
    list.textContent = "";
    for (const memberId of group.members) {
        const name = data.people[memberId].name;
        const row = element("li");
        row.append(element("strong", "", name));
        if (memberId === group.organizer) {
            row.append(element("span", "tag", "מארגן/ת"));
        } else if (canManage) {
            const button = element("button", "button quiet", "הסרה מהקבוצה");
            button.type = "button";
            button.addEventListener("click", function () {
                removeParticipant(memberId);
            });
            row.append(button);
        }
        list.append(row);
    }
    return true;
}

function openParticipants(id) {
    participantGroupId = id;
    if (!renderParticipants()) return;
    showNotice("participants-notice", "", "success");
    byId("participants-dialog").showModal();
    byId("participants-title").focus();
}

function removeParticipant(memberId) {
    if (!window.confirm("להסיר את המשתתף או המשתתפת מהקבוצה? הגישה לדיון תוסר.")) return;

    const data = loadData();
    const group = findGroup(data.groups, participantGroupId);
    if (!group || hasEnded(group, Date.now()) || group.organizer !== groupUser) {
        renderParticipants();
        return;
    }

    const index = group.members.indexOf(memberId);
    if (memberId === group.organizer || index === -1) {
        renderParticipants();
        showNotice("participants-notice", "לא ניתן להסיר את המשתתף או המשתתפת.", "error");
        return;
    }

    // Remove the membership. Keep earlier messages as part of the group's discussion.
    group.members.splice(index, 1);
    saveData(data);
    renderGroups();
    renderParticipants();
    byId("participants-title").focus();
    showNotice("participants-notice", "החברות בקבוצה הוסרה ומקום אחד התפנה.", "success");
}

function resetDiscovery() {
    byId("search-form").reset();
    updateDiscoveryFilters();
    renderGroups();
}

function changeDiscoveryFilter(event) {
    // Text search uses input. Rebuilding on blur can remove the card being clicked.
    if (event.target.id === "group-search") return;
    if (event.target.id === "filter-type") {
        updateDiscoveryFilters();
    }
    renderGroups();
}

function setupDiscovery() {
    fillOptions(byId("filter-department"), DEPARTMENTS, "כל המחלקות");
    updateDiscoveryFilters();

    const filters = byId("search-form");
    filters.addEventListener("submit", function (event) {
        event.preventDefault();
    });
    filters.addEventListener("change", changeDiscoveryFilter);
    byId("group-search").addEventListener("input", renderGroups);
    byId("reset-filters").addEventListener("click", resetDiscovery);
}

function refreshGroupsFromStorage(event) {
    // Another tab can change the same group's membership or delete it.
    if (event.key !== DATA_KEY && event.key !== null) return;
    renderGroups();
    if (!isDiscovery && byId("participants-dialog").open) renderParticipants();
}

// Refresh only when a meeting crosses its end time, not on every timer tick.
function checkGroupEnd() {
    const now = Date.now();
    for (const group of loadData().groups) {
        const end = meetingTime(group.date, group.end);
        if (end > lastGroupsRender && end <= now) {
            renderGroups();
            if (!isDiscovery && byId("participants-dialog").open) renderParticipants();
            // Keep an open editor visible, but prevent saving an ended meeting.
            if (!isDiscovery && byId("group-dialog").open && editingId !== null) {
                const edited = findGroup(loadData().groups, editingId);
                if (!edited || hasEnded(edited, now))
                    showNotice("group-form-error", "המפגש אינו זמין לעריכה.", "error");
            }
            return;
        }
    }
}

if (groupUser) {
    if (isDiscovery) {
        setupDiscovery();
    } else {
        const name = loadData().people[groupUser].name;
        byId("greeting").textContent = "שלום, " + name + "! כאן נמצאות הקבוצות שיצרת והמפגשים שהצטרפת אליהם.";
        byId("filter-type").addEventListener("change", renderGroups);
        byId("filter-status").addEventListener("change", renderGroups);
        byId("create-group").addEventListener("click", function () { openGroupEditor(null); });
    }
    window.addEventListener("pageshow", function () {
        checkGroupEnd();
        renderGroups();
        if (!isDiscovery && byId("participants-dialog").open) renderParticipants();
    });
    window.addEventListener("storage", refreshGroupsFromStorage);
    renderGroups();
    setInterval(checkGroupEnd, 1000);
}
