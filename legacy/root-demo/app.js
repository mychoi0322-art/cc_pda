const STORAGE_KEY = "starbucks-construction-schedules";
const SESSION_KEY = "starbucks-construction-session";
const DONE_KEY = "starbucks-construction-done-events";

const teams = ["본사", "충청", "전라", "경남", "경북", "강원"];
const accounts = [
  { id: "head", password: "1234", name: "본사 공사팀", team: "본사", canManageAll: true },
  { id: "chungcheong", password: "1234", name: "충청 공사팀", team: "충청", canManageAll: false },
  { id: "jeolla", password: "1234", name: "전라 공사팀", team: "전라", canManageAll: false },
  { id: "gyeongnam", password: "1234", name: "경남 공사팀", team: "경남", canManageAll: false },
  { id: "gyeongbuk", password: "1234", name: "경북 공사팀", team: "경북", canManageAll: false },
  { id: "gangwon", password: "1234", name: "강원 공사팀", team: "강원", canManageAll: false },
];

const eventTypes = [
  { key: "surveyDate", timeKey: "surveyTime", label: "현장실측", className: "survey" },
  { key: "briefingDate", timeKey: "briefingTime", label: "현장설명회", className: "briefing" },
  { key: "meetingDate", timeKey: "meetingTime", label: "착공미팅", className: "meeting" },
];

const loginPage = document.querySelector("#login-page");
const appShell = document.querySelector("#app-shell");
const loginForm = document.querySelector("#login-form");
const loginError = document.querySelector("#login-error");
const accountList = document.querySelector("#account-list");
const userLabel = document.querySelector("#user-label");
const logoutButton = document.querySelector("#logout-button");
const form = document.querySelector("#schedule-form");
const formHelp = document.querySelector("#form-help");
const list = document.querySelector("#schedule-list");
const teamSelect = document.querySelector("#team");
const tabs = document.querySelectorAll(".tab");
const pages = document.querySelectorAll(".page");
const deleteSelectedButton = document.querySelector("#delete-selected");
const selectAllSchedules = document.querySelector("#select-all-schedules");
const calendarGrid = document.querySelector("#calendar-grid");
const monthLabel = document.querySelector("#month-label");
const prevMonthButton = document.querySelector("#prev-month");
const nextMonthButton = document.querySelector("#next-month");
const todayTodos = document.querySelector("#today-todos");
const weekCalendar = document.querySelector("#week-calendar");
const saveButton = document.querySelector("#save-button");
const cancelEditButton = document.querySelector("#cancel-edit-button");
const editingIdInput = document.querySelector("#editing-id");

let schedules = loadJson(STORAGE_KEY, []);
let doneEvents = loadJson(DONE_KEY, {});
let currentUser = loadJson(SESSION_KEY, null);
let visibleMonth = new Date();
visibleMonth.setDate(1);

function loadJson(key, fallback) {
  const saved = localStorage.getItem(key);
  return saved ? JSON.parse(saved) : fallback;
}

function saveSchedules() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(schedules));
}

function saveDoneEvents() {
  localStorage.setItem(DONE_KEY, JSON.stringify(doneEvents));
}

function getTimeOptions() {
  const options = [""];
  for (let hour = 9; hour <= 18; hour += 1) {
    options.push(`${String(hour).padStart(2, "0")}:00`);
    if (hour < 18) {
      options.push(`${String(hour).padStart(2, "0")}:30`);
    }
  }
  return options;
}

function renderTimeSelects() {
  const options = getTimeOptions()
    .map((time) => `<option value="${time}">${time || "시간 선택"}</option>`)
    .join("");

  document.querySelectorAll("select[id$='-time']").forEach((select) => {
    select.innerHTML = options;
  });
}

function formatDate(value) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(`${value}T00:00:00`));
}

function formatDateTime(date, time) {
  if (!date) return "-";
  return `${formatDate(date)} ${time || ""}`.trim();
}

function formatPeriod(startDate, endDate, time) {
  if (!startDate && !endDate) return "-";
  const start = startDate ? formatDate(startDate) : "시작일 미정";
  const end = endDate ? formatDate(endDate) : "종료일 미정";
  return `${start} ~ ${end} ${time || ""}`.trim();
}

function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function canAccessSchedule(schedule) {
  if (!currentUser) return false;
  return currentUser.canManageAll || schedule.team === currentUser.team;
}

function getVisibleSchedules() {
  return schedules.filter(canAccessSchedule);
}

function eventId(schedule, eventKey) {
  return `${schedule.id}-${eventKey}`;
}

function getDatesBetween(startDate, endDate) {
  if (!startDate) return [];
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${(endDate || startDate)}T00:00:00`);
  const dates = [];

  for (const current = new Date(start); current <= end; current.setDate(current.getDate() + 1)) {
    dates.push(toDateKey(current));
  }

  return dates;
}

function getScheduleEvents() {
  return getVisibleSchedules().flatMap((schedule) => {
    const datedEvents = eventTypes
      .filter((type) => schedule[type.key])
      .map((type) => ({
        id: eventId(schedule, type.key),
        scheduleId: schedule.id,
        date: schedule[type.key],
        time: schedule[type.timeKey],
        type: type.label,
        className: type.className,
        storeName: schedule.storeName,
        address: schedule.address || schedule.region || "",
        team: schedule.team || schedule.company || "",
        siteManager: schedule.siteManager || schedule.manager || "",
        sitePhone: schedule.sitePhone || "",
      }));

    const localEvents = getDatesBetween(schedule.localStartDate, schedule.localEndDate).map((date) => ({
      id: eventId(schedule, `local-${date}`),
      scheduleId: schedule.id,
      date,
      time: schedule.localTime,
      type: "로컬공사",
      className: "local",
      storeName: schedule.storeName,
      address: schedule.address || schedule.region || "",
      team: schedule.team || schedule.company || "",
      siteManager: schedule.siteManager || schedule.manager || "",
      sitePhone: schedule.sitePhone || "",
    }));

    return [...datedEvents, ...localEvents];
  });
}

function renderAccountList() {
  accountList.innerHTML = accounts
    .map(
      (account) => `
        <li>
          <code>${account.id}</code> / <code>${account.password}</code> - ${account.name}
          <button class="quick-login" type="button" data-account-id="${account.id}">바로 로그인</button>
        </li>
      `
    )
    .join("");
}

function renderTeamOptions(selectedValue) {
  const requestedTeam = selectedValue || teamSelect.value || "본사";
  const selectedTeam = currentUser.canManageAll && teams.includes(requestedTeam) ? requestedTeam : currentUser.canManageAll ? "본사" : currentUser.team;
  teamSelect.innerHTML = teams.map((team) => `<option value="${team}">${team} 공사팀</option>`).join("");
  teamSelect.value = selectedTeam;
  teamSelect.disabled = !currentUser.canManageAll;
}

function renderList() {
  const visibleSchedules = getVisibleSchedules();

  if (visibleSchedules.length === 0) {
    list.innerHTML = `<tr><td class="empty-row" colspan="10">등록된 일정이 없습니다.</td></tr>`;
    if (selectAllSchedules) selectAllSchedules.checked = false;
    return;
  }

  list.innerHTML = visibleSchedules
    .map(
      (item) => `
        <tr>
          <td><input class="schedule-check" type="checkbox" value="${item.id}" aria-label="${item.storeName} 선택" /></td>
          <td><strong>${item.storeName}</strong></td>
          <td>${item.address || item.region || "-"}</td>
          <td>${item.team || item.company || "-"}</td>
          <td>${item.siteManager || item.manager || "-"}<br><small>${item.sitePhone || ""}</small></td>
          <td>${formatDateTime(item.surveyDate, item.surveyTime)}</td>
          <td>${formatDateTime(item.briefingDate, item.briefingTime)}</td>
          <td>${formatDateTime(item.meetingDate, item.meetingTime)}</td>
          <td>${formatPeriod(item.localStartDate, item.localEndDate, item.localTime)}</td>
          <td class="row-actions">
            <button class="edit-button" type="button" data-id="${item.id}">수정</button>
            <button class="delete-button" type="button" data-id="${item.id}">삭제</button>
          </td>
        </tr>
      `
    )
    .join("");
}

function getEventsByDate() {
  return getScheduleEvents().reduce((eventsByDate, event) => {
    if (!eventsByDate[event.date]) eventsByDate[event.date] = [];
    eventsByDate[event.date].push(event);
    return eventsByDate;
  }, {});
}

function renderCalendar() {
  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const firstDay = new Date(year, month, 1);
  const startDate = new Date(firstDay);
  startDate.setDate(1 - firstDay.getDay());

  const eventsByDate = getEventsByDate();
  const todayKey = toDateKey(new Date());

  monthLabel.textContent = new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "long",
  }).format(visibleMonth);

  const days = [];
  for (let index = 0; index < 42; index += 1) {
    const current = new Date(startDate);
    current.setDate(startDate.getDate() + index);

    const dateKey = toDateKey(current);
    const isOtherMonth = current.getMonth() !== month;
    const isToday = dateKey === todayKey;
    const events = eventsByDate[dateKey] || [];

    days.push(`
      <div class="day ${isOtherMonth ? "other-month" : ""} ${isToday ? "today" : ""}">
        <span class="date-number">${current.getDate()}</span>
        ${events.map(renderEventButton).join("")}
      </div>
    `);
  }

  calendarGrid.innerHTML = days.join("");
}

function renderEventButton(event) {
  return `
    <button class="event ${event.className}" type="button" title="${event.address}" data-schedule-id="${event.scheduleId}">
      <strong>${event.type} ${event.time || ""}</strong>
      ${event.storeName}<br>
      <small>${event.team} 공사팀</small>
    </button>
  `;
}

function getWeekRange(date) {
  const day = date.getDay();
  const start = new Date(date);
  start.setDate(date.getDate() - day);
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);

  return { start, end };
}

function renderTodoList(target, events, emptyText) {
  if (events.length === 0) {
    target.innerHTML = `<p class="empty-todo">${emptyText}</p>`;
    return;
  }

  target.innerHTML = events.map(renderTodoItem).join("");
}

function renderTodoItem(event) {
  return `
    <label class="todo-item">
      <input type="checkbox" data-event-id="${event.id}" ${doneEvents[event.id] ? "checked" : ""} />
      <span>
        <strong>${event.type} - ${event.storeName}</strong>
        <small>${formatDateTime(event.date, event.time)} · ${event.team} 공사팀 · ${event.siteManager || "담당자 미입력"} ${event.sitePhone || ""}</small>
      </span>
    </label>
  `;
}

function renderWeekCalendar(events, start) {
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    const dateKey = toDateKey(date);
    const dayEvents = events.filter((event) => event.date === dateKey);
    const label = new Intl.DateTimeFormat("ko-KR", { weekday: "short", month: "numeric", day: "numeric" }).format(date);

    return `
      <div class="week-day">
        <strong>${label}</strong>
        <div class="week-events">
          ${dayEvents.length ? dayEvents.map(renderTodoItem).join("") : `<p class="empty-todo compact">일정 없음</p>`}
        </div>
      </div>
    `;
  });

  weekCalendar.innerHTML = days.join("");
}

function renderTodos() {
  const todayKey = toDateKey(new Date());
  const { start, end } = getWeekRange(new Date());
  const events = getScheduleEvents().sort((a, b) => `${a.date}${a.time || ""}`.localeCompare(`${b.date}${b.time || ""}`));
  const weekEvents = events.filter((event) => {
    const eventDate = new Date(`${event.date}T00:00:00`);
    return eventDate >= start && eventDate <= end;
  });

  renderTodoList(
    todayTodos,
    events.filter((event) => event.date === todayKey),
    "오늘 등록된 할일이 없습니다."
  );
  renderWeekCalendar(weekEvents, start);
}

function showPage(pageId) {
  tabs.forEach((item) => item.classList.toggle("active", item.dataset.page === pageId));
  pages.forEach((page) => page.classList.toggle("active", page.id === pageId));
  render();
}

function render() {
  if (!currentUser) return;
  userLabel.textContent = `${currentUser.name} 로그인 중 · ${currentUser.canManageAll ? "전체 일정 관리 가능" : `${currentUser.team} 공사팀 일정만 관리`}`;
  renderList();
  renderCalendar();
  renderTodos();
}

function enterApp(user) {
  currentUser = user;
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  loginPage.classList.add("hidden");
  appShell.classList.remove("hidden");
  renderTeamOptions();
  showPage("todo-page");
}

function logout() {
  currentUser = null;
  localStorage.removeItem(SESSION_KEY);
  appShell.classList.add("hidden");
  loginPage.classList.remove("hidden");
  loginForm.reset();
  loginError.textContent = "";
}

function clearFormState() {
  editingIdInput.value = "";
  formHelp.textContent = "점포 정보, 공사팀, 현장 일정과 로컬공사 기간을 등록합니다.";
  saveButton.textContent = "일정 저장";
  cancelEditButton.classList.add("hidden");
  renderTeamOptions();
}

function fillForm(schedule) {
  editingIdInput.value = schedule.id;
  document.querySelector("#store-name").value = schedule.storeName || "";
  document.querySelector("#address").value = schedule.address || schedule.region || "";
  renderTeamOptions(schedule.team || schedule.company || "본사");
  document.querySelector("#site-manager").value = schedule.siteManager || schedule.manager || "";
  document.querySelector("#site-phone").value = schedule.sitePhone || "";
  document.querySelector("#survey-date").value = schedule.surveyDate || "";
  document.querySelector("#survey-time").value = schedule.surveyTime || "";
  document.querySelector("#briefing-date").value = schedule.briefingDate || "";
  document.querySelector("#briefing-time").value = schedule.briefingTime || "";
  document.querySelector("#meeting-date").value = schedule.meetingDate || "";
  document.querySelector("#meeting-time").value = schedule.meetingTime || "";
  document.querySelector("#local-start-date").value = schedule.localStartDate || schedule.startDate || "";
  document.querySelector("#local-end-date").value = schedule.localEndDate || "";
  document.querySelector("#local-time").value = schedule.localTime || schedule.startTime || "";
  document.querySelector("#memo").value = schedule.memo || "";
  formHelp.textContent = `${schedule.storeName} 일정을 수정 중입니다. 저장하면 기존 데이터가 업데이트됩니다.`;
  saveButton.textContent = "수정 저장";
  cancelEditButton.classList.remove("hidden");
  showPage("form-page");
}

function getFormSchedule(existingId) {
  const formData = new FormData(form);
  return {
    id: existingId || crypto.randomUUID(),
    storeName: formData.get("storeName").trim(),
    address: formData.get("address").trim(),
    team: currentUser.canManageAll ? formData.get("team") : currentUser.team,
    siteManager: formData.get("siteManager").trim(),
    sitePhone: formData.get("sitePhone").trim(),
    surveyDate: formData.get("surveyDate"),
    surveyTime: formData.get("surveyTime"),
    briefingDate: formData.get("briefingDate"),
    briefingTime: formData.get("briefingTime"),
    meetingDate: formData.get("meetingDate"),
    meetingTime: formData.get("meetingTime"),
    localStartDate: formData.get("localStartDate"),
    localEndDate: formData.get("localEndDate"),
    localTime: formData.get("localTime"),
    memo: formData.get("memo").trim(),
  };
}

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const id = document.querySelector("#login-id").value.trim();
  const password = document.querySelector("#login-password").value.trim();
  const account = accounts.find((item) => item.id === id && item.password === password);

  if (!account) {
    loginError.textContent = "아이디 또는 비밀번호를 확인해 주세요.";
    return;
  }

  enterApp(account);
});

accountList.addEventListener("click", (event) => {
  if (!event.target.matches(".quick-login")) return;
  const account = accounts.find((item) => item.id === event.target.dataset.accountId);
  enterApp(account);
});

logoutButton.addEventListener("click", logout);

tabs.forEach((tab) => {
  tab.addEventListener("click", () => showPage(tab.dataset.page));
});

form.addEventListener("reset", () => {
  setTimeout(clearFormState);
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const editingId = editingIdInput.value;
  const schedule = getFormSchedule(editingId);

  if (editingId) {
    schedules = schedules.map((item) => (item.id === editingId && canAccessSchedule(item) ? schedule : item));
  } else {
    schedules.push(schedule);
  }

  saveSchedules();
  form.reset();
  clearFormState();
  render();
  showPage("calendar-page");
});

cancelEditButton.addEventListener("click", () => {
  form.reset();
  clearFormState();
});

list.addEventListener("click", (event) => {
  const id = event.target.dataset.id;
  if (!id) return;

  if (event.target.matches(".edit-button")) {
    const schedule = schedules.find((item) => item.id === id && canAccessSchedule(item));
    if (schedule) fillForm(schedule);
    return;
  }

  if (event.target.matches(".delete-button")) {
    schedules = schedules.filter((item) => item.id !== id || !canAccessSchedule(item));
    saveSchedules();
    render();
  }
});

deleteSelectedButton.addEventListener("click", () => {
  const checkedIds = [...list.querySelectorAll(".schedule-check:checked")].map((checkbox) => checkbox.value);
  if (checkedIds.length === 0) {
    alert("삭제할 일정을 먼저 선택해 주세요.");
    return;
  }

  if (!confirm(`선택한 ${checkedIds.length}개 일정을 삭제할까요?`)) return;

  schedules = schedules.filter((item) => !checkedIds.includes(item.id) || !canAccessSchedule(item));
  saveSchedules();
  render();
});

selectAllSchedules.addEventListener("change", () => {
  list.querySelectorAll(".schedule-check").forEach((checkbox) => {
    checkbox.checked = selectAllSchedules.checked;
  });
});

calendarGrid.addEventListener("click", (event) => {
  const eventButton = event.target.closest(".event");
  if (!eventButton || !currentUser?.canManageAll) return;

  const schedule = schedules.find((item) => item.id === eventButton.dataset.scheduleId && canAccessSchedule(item));
  if (schedule) fillForm(schedule);
});

[todayTodos, weekCalendar].forEach((todoWrap) => {
  todoWrap.addEventListener("change", (event) => {
    if (!event.target.matches("input[type='checkbox']")) return;
    doneEvents[event.target.dataset.eventId] = event.target.checked;
    saveDoneEvents();
    renderTodos();
  });
});

prevMonthButton.addEventListener("click", () => {
  visibleMonth.setMonth(visibleMonth.getMonth() - 1);
  renderCalendar();
});

nextMonthButton.addEventListener("click", () => {
  visibleMonth.setMonth(visibleMonth.getMonth() + 1);
  renderCalendar();
});

renderAccountList();
renderTimeSelects();

if (currentUser) {
  enterApp(currentUser);
}
