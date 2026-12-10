const chatUser = startProtectedPage();
// Read the group ID from the link, such as chat.html?id=2.
const chatId = Number(new URLSearchParams(window.location.search).get("id"));

// Build the message list in saved order and distinguish the current user’s messages.
function renderMessages(group, people) {
    const list = byId("messages");
    list.textContent = "";

    if (group.messages.length === 0) {
        list.append(element("p", "chat-empty", "עדיין אין הודעות בקבוצה. אפשר לפתוח את השיחה."));
    }

    for (const message of group.messages) {
        const item = element("article", "message");
        if (message.sender === chatUser) item.className = "message own-message";
        const header = element("header", "message-meta");
        const date = new Date(message.time);
        const dateLabel = date.toLocaleDateString("he-IL");
        const timeLabel = date.toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" });
        const time = element("time", "", dateLabel + " · " + timeLabel);
        time.dateTime = date.toISOString();
        header.append(element("strong", "", people[message.sender].name), time);
        item.append(header, element("p", "", message.text));
        list.append(item);
    }

    list.scrollTop = list.scrollHeight;
}

// Check membership and meeting status before displaying the discussion.
function renderChat() {
    const data = loadData();
    const group = findGroup(data.groups, chatId);
    const panel = byId("chat-panel");

    if (!group || !currentMember(group, chatUser)) {
        panel.hidden = true;
        byId("messages").textContent = "";
        byId("chat-title").textContent = "צ׳אט הקבוצה";
        byId("chat-details").textContent = "";
        showNotice("chat-error", "הקבוצה לא נמצאה או שאזור הדיון פתוח לחברי הקבוצה בלבד.", "error");
        return;
    }

    if (hasEnded(group, Date.now())) {
        panel.hidden = true;
        byId("messages").textContent = "";
        byId("chat-title").textContent = group.name;
        byId("chat-details").textContent = "";
        showNotice("chat-error", "הצ׳אט נסגר כי המפגש הסתיים.", "error");
        return;
    }

    showNotice("chat-error", "", "error");
    panel.hidden = false;
    byId("chat-title").textContent = group.name;
    const details = byId("chat-details");
    const hours = element("bdi", "", group.start + "–" + group.end);
    hours.dir = "ltr";
    details.textContent = displayDate(group.date) + " · ";
    details.append(hours, " · " + group.location + " · " + group.members.length + " משתתפים");
    renderMessages(group, data.people);
}

// Validate and save a message, then update the discussion without reloading the page.
function sendMessage(event) {
    event.preventDefault();
    const data = loadData();
    const group = findGroup(data.groups, chatId);
    const input = byId("message-text");
    const text = input.value.trim();

    if (!group || !currentMember(group, chatUser) || hasEnded(group, Date.now())) {
        renderChat();
        return;
    }
    if (!text || text.length > 700) {
        showNotice("message-error", "יש להזין הודעה באורך 1 עד 700 תווים.", "error");
        input.focus();
        return;
    }

    group.messages.push({ sender: chatUser, text: text, time: Date.now() });
    saveData(data);
    renderMessages(group, data.people);
    input.value = "";
    showNotice("message-error", "", "error");
    input.focus();
}

function refreshChatFromStorage(event) {
    // Recheck access in an open chat when membership changes in another tab.
    if (event.key === DATA_KEY || event.key === null) renderChat();
}

// Close an open chat when its meeting reaches the end time.
function checkChatEnd() {
    if (byId("chat-panel").hidden) return;
    const group = findGroup(loadData().groups, chatId);
    if (!group || !currentMember(group, chatUser) || hasEnded(group, Date.now())) {
        renderChat();
    }
}

if (chatUser) {
    byId("message-form").addEventListener("submit", sendMessage);
    window.addEventListener("pageshow", renderChat);
    window.addEventListener("storage", refreshChatFromStorage);
    renderChat();
    setInterval(checkChatEnd, 1000);
}
