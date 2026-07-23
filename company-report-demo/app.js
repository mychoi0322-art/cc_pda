const STORAGE_KEY = "company-report-demo-schedules";

const eventTypes = [
  { date: "surveyDate", time: "surveyTime", label: "현장실측", className: "survey" },
  { date: "briefingDate", time: "briefingTime", label: "현장설명회", className: "briefing" },
  { date: "meetingDate", time: "meetingTime", label: "착공미팅", className: "meeting" },
];

const navButtons = document.querySelectorAll(".nav-button");
const pages = document.querySelectorAll(".page");
const form = document.querySelector("#schedule-form");
const list = document.querySelector("#schedule-list");
const calendarGrid = document.querySelector("#calendar-grid");
const monthLabel = document.querySelector("#month-label");
const prevMonth = document.querySelector("#prev-month");
const nextMonth = document.querySelector("#next-month");
const deleteSelected = document.querySelector("#delete-selected");
const selectAll = document.querySelector("#select-all");
const saveButton = document.querySelector("#save-button");
const cancelEdit = document.querySelector("#cancel-edit");
const editingId = document.querySelector("#editing-id");

let schedules = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
let visibleMonth = new Date();
visibleMonth.setDate(1);

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(schedules));
}

function showPage(pageId) {
  navButtons.forEach((button) => button.classList.toggle("active", button.dataset.page === pageId));
  pages.forEach((page) => page.classList.toggle("active", page.id === pageId));
  render();
}

function timeOptions() {
  const values = [""];
  for (let hour = 9; hour <= 18; hour += 1) {
    values.push(`${String(hour).padStart(2, "0")}:00`);
    if (hour < 18) values.push(`${String(hour).padStart(2, "0")}:30`);
  }
  return values.map((time) => `<option value="${time}">${time || "시간 선택"}</option>`).join("");
}

function setupTimeSelects() {
  document.querySelectorAll("select[id$='-time']").forEach((select) => {
    select.innerHTML = timeOptions();
  });
}

function dateKey(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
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

function getRangeDates(startDate, endDate) {
  if (!startDate) return [];
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate || startDate}T00:00:00`);
  const dates = [];
  for (const day = new Date(start); day <= end; day.setDate(day.getDate() + 1)) {
    dates.push(dateKey(day));
  }
  return dates;
}

function getEvents() {
  return schedules.flatMap((schedule) => {
    const events = eventTypes
      .filter((type) => schedule[type.date])
      .map((type) => ({
        scheduleId: schedule.id,
        date: schedule[type.date],
        time: schedule[type.time],
        label: type.label,
        className: type.className,
        storeName: schedule.storeName,
        team: schedule.team,
      }));

    const localEvents = getRangeDates(schedule.localStart, schedule.localEnd).map((date) => ({
      scheduleId: schedule.id,
      date,
      time: "",
      label: "로컬공사",
      className: "local",
      storeName: schedule.storeName,
      team: schedule.team,
    }));

    return [...events, ...localEvents];
  });
}

function renderCalendar() {
  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const firstDay = new Date(year, month, 1);
  const startDate = new Date(firstDay);
  startDate.setDate(1 - firstDay.getDay());
  const today = dateKey(new Date());
  const events = getEvents();

  monthLabel.textContent = new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "long",
  }).format(visibleMonth);

  calendarGrid.innerHTML = Array.from({ length: 42 }, (_, index) => {
    const current = new Date(startDate);
    current.setDate(startDate.getDate() + index);
    const key = dateKey(current);
    const dayEvents = events.filter((event) => event.date === key);

    return `
      <div class="day ${current.getMonth() !== month ? "other-month" : ""} ${key === today ? "today" : ""}">
        <span class="date-number">${current.getDate()}</span>
        ${dayEvents
          .map(
            (event) => `
              <button class="event ${event.className}" type="button" data-id="${event.scheduleId}">
                <strong>${event.label} ${event.time || ""}</strong><br>
                ${event.storeName}<br>
                <small>${event.team} 공사팀</small>
              </button>
            `
          )
          .join("")}
      </div>
    `;
  }).join("");
}

function renderList() {
  if (schedules.length === 0) {
    list.innerHTML = `<tr><td colspan="8">등록된 일정이 없습니다.</td></tr>`;
    selectAll.checked = false;
    return;
  }

  list.innerHTML = schedules
    .map(
      (schedule) => `
        <tr>
          <td><input class="row-check" type="checkbox" value="${schedule.id}" /></td>
          <td><strong>${schedule.storeName}</strong></td>
          <td>${schedule.address}</td>
          <td>${schedule.team}</td>
          <td>${formatDateTime(schedule.surveyDate, schedule.surveyTime)}</td>
          <td>${formatDateTime(schedule.briefingDate, schedule.briefingTime)}</td>
          <td>${formatDateTime(schedule.meetingDate, schedule.meetingTime)}</td>
          <td>
            <button class="edit-button" type="button" data-id="${schedule.id}">수정</button>
            <button class="delete-button" type="button" data-id="${schedule.id}">삭제</button>
          </td>
        </tr>
      `
    )
    .join("");
}

function render() {
  renderCalendar();
  renderList();
}

function readForm(id) {
  return {
    id: id || crypto.randomUUID(),
    storeName: document.querySelector("#store-name").value.trim(),
    address: document.querySelector("#address").value.trim(),
    team: document.querySelector("#team").value,
    manager: document.querySelector("#manager").value.trim(),
    phone: document.querySelector("#phone").value.trim(),
    surveyDate: document.querySelector("#survey-date").value,
    surveyTime: document.querySelector("#survey-time").value,
    briefingDate: document.querySelector("#briefing-date").value,
    briefingTime: document.querySelector("#briefing-time").value,
    meetingDate: document.querySelector("#meeting-date").value,
    meetingTime: document.querySelector("#meeting-time").value,
    localStart: document.querySelector("#local-start").value,
    localEnd: document.querySelector("#local-end").value,
    memo: document.querySelector("#memo").value.trim(),
  };
}

function fillForm(schedule) {
  editingId.value = schedule.id;
  document.querySelector("#store-name").value = schedule.storeName;
  document.querySelector("#address").value = schedule.address;
  document.querySelector("#team").value = schedule.team;
  document.querySelector("#manager").value = schedule.manager;
  document.querySelector("#phone").value = schedule.phone;
  document.querySelector("#survey-date").value = schedule.surveyDate;
  document.querySelector("#survey-time").value = schedule.surveyTime;
  document.querySelector("#briefing-date").value = schedule.briefingDate;
  document.querySelector("#briefing-time").value = schedule.briefingTime;
  document.querySelector("#meeting-date").value = schedule.meetingDate;
  document.querySelector("#meeting-time").value = schedule.meetingTime;
  document.querySelector("#local-start").value = schedule.localStart;
  document.querySelector("#local-end").value = schedule.localEnd;
  document.querySelector("#memo").value = schedule.memo;
  saveButton.textContent = "수정 저장";
  cancelEdit.classList.remove("hidden");
  showPage("input-page");
}

function resetEditMode() {
  editingId.value = "";
  saveButton.textContent = "일정 저장";
  cancelEdit.classList.add("hidden");
}

navButtons.forEach((button) => {
  button.addEventListener("click", () => showPage(button.dataset.page));
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const id = editingId.value;
  const schedule = readForm(id);
  schedules = id ? schedules.map((item) => (item.id === id ? schedule : item)) : [...schedules, schedule];
  save();
  form.reset();
  resetEditMode();
  showPage("calendar-page");
});

form.addEventListener("reset", () => {
  setTimeout(resetEditMode);
});

cancelEdit.addEventListener("click", () => {
  form.reset();
  resetEditMode();
});

list.addEventListener("click", (event) => {
  const id = event.target.dataset.id;
  if (!id) return;

  if (event.target.matches(".edit-button")) {
    const schedule = schedules.find((item) => item.id === id);
    if (schedule) fillForm(schedule);
  }

  if (event.target.matches(".delete-button")) {
    schedules = schedules.filter((item) => item.id !== id);
    save();
    render();
  }
});

calendarGrid.addEventListener("click", (event) => {
  const button = event.target.closest(".event");
  if (!button) return;
  const schedule = schedules.find((item) => item.id === button.dataset.id);
  if (schedule) fillForm(schedule);
});

selectAll.addEventListener("change", () => {
  list.querySelectorAll(".row-check").forEach((checkbox) => {
    checkbox.checked = selectAll.checked;
  });
});

deleteSelected.addEventListener("click", () => {
  const ids = [...list.querySelectorAll(".row-check:checked")].map((checkbox) => checkbox.value);
  if (ids.length === 0) {
    alert("삭제할 일정을 선택해 주세요.");
    return;
  }
  schedules = schedules.filter((schedule) => !ids.includes(schedule.id));
  save();
  render();
});

prevMonth.addEventListener("click", () => {
  visibleMonth.setMonth(visibleMonth.getMonth() - 1);
  renderCalendar();
});

nextMonth.addEventListener("click", () => {
  visibleMonth.setMonth(visibleMonth.getMonth() + 1);
  renderCalendar();
});

setupTimeSelects();
render();
