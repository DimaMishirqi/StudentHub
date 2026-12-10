const DATA_KEY = "studentHub.original.rules.v1";
const SESSION_KEY = "studentHub.original.user.v1";
const DEMO_EMAIL = "demo@post.bgu.ac.il";
const DEMO_CODE = "Student123!";

const TYPES = { study: "קבוצת למידה", social: "מפגש חברתי" };
const CATEGORIES = {
    study: ["חזרה על חומר הרצאה", "הכנה למבחנים", "עבודת בית", "אחר"],
    social: ["ספורט", "משחקי חברה", "משחקי מחשב", "מפגשים חברתיים", "בילויים", "אחר"]
};
const DEPARTMENTS = ["הנדסת תעשייה וניהול", "מתמטיקה", "מדעי המחשב","ניהול"];

function byId(id) {
    return document.getElementById(id);
}

function element(tag, className, value) {
    // Create a DOM element that can later be added to the page with append.
    const node = document.createElement(tag);
    if (className) node.className = className;
    // Treat content supplied by users as text so it cannot become HTML.
    if (value !== undefined) node.textContent = value;
    return node;
}

function showNotice(id, message, type) {
    const notice = byId(id);
    notice.className = "notice " + type;
    notice.textContent = message;
    notice.hidden = !message;
}

function dateWithOffset(days) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") +
        "-" + String(date.getDate()).padStart(2, "0");
}

function createDemoData() {
    const people = {
        demo: { name: "דניאל כהן", email: DEMO_EMAIL, program: "ניהול מערכות מידע", year: "ב׳" },
        noa: { name: "נועה לוי" },
        maya: { name: "מאיה בן־דוד" },
        amir: { name: "אמיר חדד" }
    };

    // Relative dates keep the initial examples useful whenever first opened.
    const groups = [
        {
            id: 1, name: "לומדים לבחינה בבניית מערכות WEB", type: "study", category: "הכנה למבחנים",
            description: "נפתור שאלות משנים קודמות ונחזור יחד על HTML, CSS ו־JavaScript.",
            department: "הנדסת תעשייה וניהול", course: "בניית מערכות מבוססות WEB",
            date: dateWithOffset(1), start: "16:00", end: "18:00", location: "בניין 37, חדר 205",
            capacity: 6, organizer: "noa", members: ["noa", "amir"],
            messages: [{ sender: "noa", text: "היי! כדאי להביא שאלה אחת שתרצו לפתור יחד.", time: Date.now() }]
        },
        {
            id: 2, name: "תרגול לקראת מבחן בבסיסי נתונים", type: "study", category: "הכנה למבחנים",
            description: "נתרגל שאילתות ונעבור על נרמול ומידול נתונים.",
            department: "הנדסת תעשייה וניהול", course: "בסיסי נתונים",
            date: dateWithOffset(2), start: "17:00", end: "19:00", location: "ספריית ארן, קומת כניסה",
            capacity: 8, organizer: "demo", members: ["demo", "maya", "noa"],
            messages: [{ sender: "maya", text: "אביא את דף התרגול מהשיעור האחרון.", time: Date.now() }]
        },
        {
            id: 3, name: "עובדים יחד על מטלת סטטיסטיקה", type: "study", category: "עבודת בית",
            description: "נעבור על השאלות במטלה ונשווה דרכי פתרון.",
            department: "מתמטיקה", course: "מבוא לסטטיסטיקה",
            date: dateWithOffset(3), start: "14:00", end: "16:00", location: "בניין 26, כיתה 101",
            capacity: 2, organizer: "maya", members: ["maya", "amir"], messages: []
        },
        {
            id: 4, name: "כדורגל במרכז הספורט", type: "social", category: "ספורט",
            description: "משחק ידידות פתוח לכל הרמות. הביאו מים ונעלי ספורט.",
            department: "", course: "", date: dateWithOffset(4), start: "18:30", end: "20:00",
            location: "מרכז הספורט, מגרש 2", capacity: 12, organizer: "amir", members: ["amir", "demo", "noa"],
            messages: [{ sender: "amir", text: "ניפגש בכניסה למגרש כמה דקות לפני ההתחלה.", time: Date.now() }]
        },
        {
            id: 5, name: "ערב משחקי קופסה", type: "social", category: "משחקי חברה",
            description: "ערב של משחקים קצרים. אפשר להביא משחק אהוב מהבית.",
            department: "", course: "", date: dateWithOffset(5), start: "19:00", end: "21:30",
            location: "בית הסטודנט, קומת כניסה", capacity: 10, organizer: "maya", members: ["maya", "noa"], messages: []
        },
        {
            id: 6, name: "קפה והיכרות בקמפוס", type: "social", category: "מפגשים חברתיים",
            description: "הפסקת קפה לסטודנטים שרוצים להכיר חברים ממחלקות שונות.",
            department: "", course: "", date: dateWithOffset(6), start: "11:00", end: "12:15",
            location: "רחבת בית הסטודנט", capacity: 10, organizer: "noa", members: ["noa"], messages: []
        },
        {
            id: 7, name: "חזרה על מבני נתונים", type: "study", category: "חזרה על חומר הרצאה",
            description:"לסכם את החומר על רשימות, עצים ותורים",
            department: "מדעי המחשב", course: "מבני נתונים",
            date: dateWithOffset(-3), start: "10:00", end: "12:00", location: "ספריית ארן, חדר 4",
            capacity: 5, organizer: "demo", members: ["demo", "amir"], messages: []
        }
    ];
    return { people: people, groups: groups, nextGroupId: 8, nextUserId: 1 };
}

const PERSON_FIELDS = ["name", "email", "program", "year"];
const GROUP_FIELDS = ["id", "name", "type", "category", "description",
    "department", "course", "date", "start", "end", "location", "capacity", "organizer"];

// Convert profiles, groups, memberships and messages into rows for local storage.
function saveData(data) {
    const rows = [];
    rows.push(["counts", data.nextGroupId, data.nextUserId]);

    for (const id in data.people) {
        const row = ["person", id];
        for (const field of PERSON_FIELDS) {
            row.push(data.people[id][field] || "");
        }
        rows.push(row);
    }

    for (const group of data.groups) {
        const row = ["group"];
        for (const field of GROUP_FIELDS) row.push(group[field]);
        rows.push(row);
        for (const member of group.members) {
            rows.push(["member", group.id, member]);
        }
        for (const message of group.messages) {
            rows.push(["message", group.id, message.sender, message.text, message.time]);
        }
    }

    const lines = [];
    for (const row of rows) {
        const cells = [];
        for (const value of row) cells.push(encodeURIComponent(value));
        lines.push(cells.join("|"));
    }
    localStorage.setItem(DATA_KEY, lines.join("\n"));
}

// Rebuild the saved objects from storage, or initialize demo data on first use.
function loadData() {
    const saved = localStorage.getItem(DATA_KEY);
    if (!saved) {
        const data = createDemoData();
        saveData(data);
        return data;
    }

    const data = { people: {}, groups: [], nextGroupId: 8, nextUserId: 1 };
    for (const line of saved.split("\n")) {
        const row = [];
        for (const cell of line.split("|")) row.push(decodeURIComponent(cell));

        if (row[0] === "counts") {
            data.nextGroupId = Number(row[1]);
            data.nextUserId = Number(row[2]);
        } else if (row[0] === "person") {
            const person = {};
            for (let i = 0; i < PERSON_FIELDS.length; i++) {
                if (row[i + 2] !== "") person[PERSON_FIELDS[i]] = row[i + 2];
            }
            data.people[row[1]] = person;
        } else if (row[0] === "group") {
            const group = {};
            for (let i = 0; i < GROUP_FIELDS.length; i++) {
                group[GROUP_FIELDS[i]] = row[i + 1];
            }
            group.id = Number(group.id);
            group.capacity = Number(group.capacity);
            group.members = [];
            group.messages = [];
            data.groups.push(group);
        } else if (row[0] === "member") {
            const group = findGroup(data.groups, Number(row[1]));
            group.members.push(row[2]);
        } else if (row[0] === "message") {
            const group = findGroup(data.groups, Number(row[1]));
            group.messages.push({ sender: row[2], text: row[3], time: Number(row[4]) });
        }
    }
    return data;
}

// Search the group array by its unique ID.
function findGroup(groups, id) {
    for (const group of groups) {
        if (group.id === id) return group;
    }
    return null;
}

function meetingTime(date, time) {
    // getTime returns milliseconds, so meeting order can be compared as numbers.
    return new Date(date + "T" + time).getTime();
}

// Compare the meeting end time with the current time.
function hasEnded(group, now) {
    return meetingTime(group.date, group.end) <= now;
}

function displayDate(date) {
    return new Date(date + "T12:00").toLocaleDateString("he-IL", {
        weekday: "short", day: "numeric", month: "long", year: "numeric"
    });
}

function currentMember(group, userId) {
    return group.organizer === userId || group.members.includes(userId);
}

// Check whether the candidate overlaps an active meeting of this user.
function findOverlap(candidate, groups, userId, now, excludedId) {
    if (hasEnded(candidate, now)) return null;

    for (const group of groups) {
        if (group.id === excludedId || group.date !== candidate.date) continue;
        if (!currentMember(group, userId) || hasEnded(group, now)) continue;

        // The form stores times as HH:MM. If the endpoints touch, they do not overlap.
        if (candidate.start < group.end && group.start < candidate.end) return group;
    }
    return null;
}

function startSession(userId) {
    // Only the active profile ID is stored for this tab.
    sessionStorage.setItem(SESSION_KEY, userId);
    window.location.replace("index.html");
}

function signOut() {
    sessionStorage.removeItem(SESSION_KEY);
    window.location.replace("login.html");
}

// Check the session and initialize the shared navigation and profile controls.
function startProtectedPage() {
    const userId = sessionStorage.getItem(SESSION_KEY);
    const person = loadData().people[userId];
    if (!person || !person.email) {
        signOut();
        return null;
    }

    byId("account-name").textContent = person.name;
    byId("account-avatar").textContent = person.name[0];
    byId("logout").addEventListener("click", signOut);
    byId("profile-email").textContent = person.email;
    byId("profile-program").textContent = person.program;
    byId("profile-year").textContent = "שנה: " + person.year;
    byId("account-toggle").addEventListener("click", function () {
        const options = byId("account-options");
        options.hidden = !options.hidden;
        if (options.hidden) {
            byId("profile-info").hidden = true;
        }
    });
    byId("profile-toggle").addEventListener("click", function () {
        const info = byId("profile-info");
        info.hidden = !info.hidden;
    });

    byId("menu-toggle").addEventListener("click", function () {
        const menu = byId("site-nav");
        menu.classList.toggle("is-open");
    });

    // Recheck the session after returning with the browser's Back button.
    window.addEventListener("pageshow", function () {
        if (sessionStorage.getItem(SESSION_KEY) !== userId) signOut();
    });

    document.body.hidden = false;
    return userId;
}

// Show feedback next to the field without changing the form's submitted values.
function showFieldStatus(field, error) {
    const id = field.id + "-feedback";
    let feedback = byId(id);
    if (!feedback) {
        feedback = element("small", "field-feedback");
        feedback.id = id;
        const label = document.querySelector('label[for="' + field.id + '"]');
        // Password and capacity inputs have a separate wrapper for their buttons.
        if (label.contains(field)) label.append(feedback);
        else field.parentElement.parentElement.append(feedback);
    }
    field.classList.remove("field-invalid", "field-valid");
    feedback.textContent = error;
    feedback.hidden = !error;
    if (!field.disabled) field.classList.add(error ? "field-invalid" : "field-valid");
}

// Reset feedback when opening a new form or hiding a conditional field.
function clearFieldStatus(field) {
    field.classList.remove("field-invalid", "field-valid");
    const feedback = byId(field.id + "-feedback");
    if (feedback) feedback.hidden = true;
}
