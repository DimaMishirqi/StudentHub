const isRegistration = document.body.dataset.page === "register";
const authForm = byId("auth-form");

// Find a registered profile by email.
function findUser(people, email) {
    for (const userId in people) {
        if (people[userId].email === email) return userId;
    }
    return null;
}

// Scan each character to check the four required character types.
function validPracticePassword(password) {
    let upper = false, lower = false, digit = false, symbol = false;
    if (password.length < 8) return false;
    for (let i = 0; i < password.length; i++) {
        const ch = password[i];
        if (ch >= "A" && ch <= "Z") upper = true;
        else if (ch >= "a" && ch <= "z") lower = true;
        else if (ch >= "0" && ch <= "9") digit = true;
        else if (ch >= "!" && ch <= "~") symbol = true;
        else return false;
    }
    return upper && lower && digit && symbol;
}

function register(data, email, password) {
    const first = byId("first-name").value.trim();
    const last = byId("last-name").value.trim();
    const program = byId("program").value.trim();
    const year = byId("year").value;

    if (!first || !last || !program || !year || !byId("confirm-password").value) {
        return "יש למלא את כל שדות ההרשמה.";
    }
    if (!validPracticePassword(password)) {
        return "הסיסמה חייבת לכלול לפחות 8 תווים, אות אנגלית גדולה וקטנה, ספרה וסימן מיוחד, ללא רווחים.";
    }
    if (password !== byId("confirm-password").value) return "הסיסמאות שהוזנו אינן זהות.";
    if (findUser(data.people, email)) return "כבר קיים פרופיל עם כתובת הדוא״ל הזאת.";

    const userId = "student" + data.nextUserId;
    data.nextUserId++;
    // Only profile fields are saved. Every simulated account signs in with the public demo code.
    data.people[userId] = { name: first + " " + last, email: email, program: program, year: year };
    saveData(data);
    startSession(userId);
    return "";
}

// Validate one field as it changes, without creating an account or starting a session.
function authFieldError(field) {
    const value = field.value.trim();
    if (!value) return "יש למלא שדה זה.";
    if (field.id === "email") {
        if (!field.validity.valid || !value.toLowerCase().endsWith("@post.bgu.ac.il"))
            return "יש להזין דוא״ל אוניברסיטאי תקין.";
        const userId = findUser(loadData().people, value.toLowerCase());
        if (isRegistration && userId) return "כתובת הדוא״ל כבר רשומה במערכת.";
        if (!isRegistration && !userId) return "כתובת הדוא״ל אינה רשומה במערכת.";
    }
    if (isRegistration && field.id === "password" && !validPracticePassword(field.value))
        return "לפחות 8 תווים: אות גדולה וקטנה באנגלית, ספרה וסימן מיוחד, ללא רווחים.";
    if (!isRegistration && field.id === "password" && field.value !== DEMO_CODE)
        return "יש להזין את קוד ההדגמה.";
    if (field.id === "confirm-password" && field.value !== byId("password").value)
        return "הסיסמאות אינן זהות.";
    return "";
}

// On submit, mark every invalid required field, including untouched ones.
function validateAuthFields() {
    let valid = true;
    for (const field of authForm.querySelectorAll("[required]")) {
        const error = authFieldError(field);
        showFieldStatus(field, error);
        if (error) valid = false;
    }
    return valid;
}

function submitAuthForm(event) {
    // Keep the form on this page while JavaScript validates the simulation.
    event.preventDefault();
    if (!validateAuthFields()) {
        showNotice("auth-error", "יש לתקן את השדות המסומנים.", "error");
        return;
    }
    const emailField = byId("email");
    const email = emailField.value.trim().toLowerCase();
    const password = byId("password").value;
    let error = "";

    if (!email || !password.trim()) {
        error = "יש למלא את שדות הדוא״ל והסיסמה.";
    } else if (!emailField.validity.valid || !email.endsWith("@post.bgu.ac.il")) {
        // The email input checks the format. The suffix is a simulation rule.
        error = "יש להזין כתובת דוא״ל בתבנית name@post.bgu.ac.il.";
    } else {
        const data = loadData();
        if (isRegistration) {
            error = register(data, email, password);
        } else {
            const userId = findUser(data.people, email);
            if (userId && password === DEMO_CODE) startSession(userId);
            else error = "פרטי הכניסה לא התאימו. הזינו דוא״ל רשום ואת קוד ההדגמה.";
        }
    }

    showNotice("auth-error", error, "error");
}

authForm.addEventListener("submit", submitAuthForm);

if (!isRegistration) {
    byId("fill-demo").addEventListener("click", function () {
        byId("email").value = DEMO_EMAIL;
        byId("password").value = DEMO_CODE;
        validateAuthFields();
        showNotice("auth-error", "", "error");
        authForm.querySelector("[type=submit]").focus();
    });
}

function togglePassword(field, button) {
    if (field.type === "password") {
        field.type = "text";
        button.classList.add("password-visible");
        button.title = "הסתרת סיסמה";
    } else {
        field.type = "password";
        button.classList.remove("password-visible");
        button.title = "הצגת סיסמה";
    }
}
byId("show-password").addEventListener("click", function () {
    togglePassword(byId("password"), byId("show-password"));
});
if (isRegistration) {
    byId("show-confirm-password").addEventListener("click", function () {
        togglePassword(byId("confirm-password"), byId("show-confirm-password"));
    });
}
// Recheck the changed field immediately, and password confirmation when its source changes.
authForm.addEventListener("input", function (event) {
    const field = event.target;
    if (!field.required) return;
    showFieldStatus(field, authFieldError(field));
    if (isRegistration && field.id === "password" && byId("confirm-password").value) {
        const confirmation = byId("confirm-password");
        showFieldStatus(confirmation, authFieldError(confirmation));
    }
    showNotice("auth-error", "", "error");
});
