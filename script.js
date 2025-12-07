const days = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

let currentData = null;
let selectedDayIndex = new Date().getDay();

const daySelector = document.getElementById("day-selector");
const scheduleContainer = document.getElementById("schedule-container");
const sectionTitle = document.getElementById("section-title");
const dateDisplay = document.getElementById("current-date-display");
const emptyState = document.getElementById("empty-state");
const clockElement = document.getElementById("clock");
const sectionSelect = document.getElementById("section-select");

window.addEventListener("DOMContentLoaded", () => {
  updateClock();
  setInterval(updateClock, 1000);

  const saved = localStorage.getItem("SavedSection");

  if (saved) {
    sectionSelect.value = saved;
    loadTimetableData(saved);
  } else {
    loadTimetableData(sectionSelect.value);
  }

  sectionSelect.addEventListener("change", (e) => {
    const newFile = e.target.value;

    loadTimetableData(newFile);

    selectedDayIndex = new Date().getDay();
  });
});

function updateClock() {
  const now = new Date();
  clockElement.innerText = now.toLocaleTimeString("en-US", { hour12: false });
  dateDisplay.innerText = now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  highlightActiveClasses();
}

async function loadTimetableData(fileName) {
  sectionTitle.innerText = "Loading...";
  scheduleContainer.innerHTML =
    '<div class="flex justify-center p-8"><i class="fa-solid fa-circle-notch fa-spin text-indigo-500 text-3xl"></i></div>';

  try {
    const res = await fetch(`Sections/${fileName}`);
    if (!res.ok) throw new Error("File not found.");

    currentData = await res.json();
    localStorage.setItem("SavedSection", fileName);

    processData(currentData);
  } catch (err) {
    console.error("Error loading timetable:", err);
    sectionTitle.innerText = "Section Not Found";
    scheduleContainer.innerHTML = "";
  }
}

function processData(data) {
  sectionTitle.innerText = data.section;
  renderDays();
  renderSchedule(selectedDayIndex);
}

function renderDays() {
  daySelector.innerHTML = "";

  days.forEach((day, index) => {
    const isSelected = index === selectedDayIndex;
    const isToday = index === new Date().getDay();

    const btn = document.createElement("button");
    btn.className = `
      flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-all duration-200
      ${
        isSelected
          ? "bg-indigo-600 text-white shadow-md scale-105"
          : "bg-white text-slate-600 hover:bg-slate-200 border border-slate-100"
      }
      ${isToday && !isSelected ? "border-indigo-300 border-2" : ""}
    `;

    const todayIndicator =
      isToday && !isSelected
        ? '<span class="ml-1 w-2 h-2 rounded-full bg-indigo-500 inline-block"></span>'
        : "";

    btn.innerHTML = `${day.substring(0, 3)} ${todayIndicator}`;

    btn.onclick = () => {
      selectedDayIndex = index;
      renderDays();
      renderSchedule(index);
    };

    daySelector.appendChild(btn);
  });

  const selectedBtn = daySelector.children[selectedDayIndex];
  if (selectedBtn) {
    selectedBtn.scrollIntoView({
      behavior: "smooth",
      inline: "center",
    });
  }
}

function renderSchedule(dayIndex) {
  scheduleContainer.innerHTML = "";
  const dayName = days[dayIndex];

  if (
    !currentData ||
    !currentData.schedule[dayName] ||
    currentData.schedule[dayName].length === 0
  ) {
    emptyState.classList.remove("hidden");
    return;
  }

  emptyState.classList.add("hidden");

  const classes = [...currentData.schedule[dayName]];
  classes.forEach((item, index) => {
    const card = document.createElement("div");
    card.className =
      "bg-white p-4 rounded-xl shadow-sm border-l-4 border-indigo-500 animate-card relative overflow-hidden group hover:shadow-md transition-shadow";
    card.style.animationDelay = `${index * 0.1}s`;

    let icon = "fa-book";
    if (item.type === "Lab") icon = "fa-flask";
    if (item.type === "Workshop") icon = "fa-laptop-code";
    if (item.type === "Other") icon = "fa-users";

    card.innerHTML = `
      <div class="flex justify-between items-start relative z-10">
        <div class="flex items-start gap-4">
          <div class="w-12 h-12 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600 shrink-0">
            <i class="fa-solid ${icon} text-xl"></i>
          </div>
          <div>
            <h3 class="font-bold text-slate-800 text-lg leading-tight">${item.subject}</h3>
            <div class="text-slate-500 text-sm mt-1 flex flex-wrap gap-x-4">
              <span class="flex items-center gap-1"><i class="fa-regular fa-clock text-xs"></i> ${item.time}</span>
              <span class="flex items-center gap-1"><i class="fa-solid fa-location-dot text-xs"></i> ${item.room}</span>
            </div>
            <div class="mt-2 text-xs font-semibold text-indigo-600 bg-indigo-50 inline-block px-2 py-1 rounded">
              ${item.type} • ${item.prof}
            </div>
          </div>
        </div>
      </div>
      <div class="status-indicator absolute top-4 right-4 text-xs font-bold text-white px-2 py-1 rounded hidden"></div>
    `;

    card.dataset.timeRange = item.time;
    scheduleContainer.appendChild(card);
  });

  highlightActiveClasses();
}

function highlightActiveClasses() {
  if (selectedDayIndex !== new Date().getDay()) return;

  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const cards = scheduleContainer.children;

  Array.from(cards).forEach((card) => {
    if (!card.dataset.timeRange) return;

    const [start, end] = card.dataset.timeRange.split(" - ");
    const startMinutes = timeToMinutes(start);
    const endMinutes = timeToMinutes(end);

    const indicator = card.querySelector(".status-indicator");

    if (currentMinutes >= startMinutes && currentMinutes < endMinutes) {
      card.classList.add("border-green-500", "ring-2", "ring-green-100");
      card.classList.remove("opacity-60", "bg-slate-50");
      indicator.classList.remove("hidden");
      indicator.classList.add("bg-green-500");
      indicator.innerText = "NOW";
    } else if (currentMinutes > endMinutes) {
      card.classList.add("border-slate-300", "opacity-60", "bg-slate-50");
    }
  });
}

function timeToMinutes(timeStr) {
  const [hours, minutes] = timeStr.split(":").map(Number);
  return hours * 60 + minutes;
}
