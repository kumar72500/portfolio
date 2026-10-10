const form = document.getElementById("studentForm");
const tableBody = document.getElementById("studentTable");
const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");
const emptyState = document.getElementById("emptyState");
const message = document.getElementById("message");

const totalStudents = document.getElementById("totalStudents");
const activeStudents = document.getElementById("activeStudents");
const totalCourses = document.getElementById("totalCourses");
const recordCount = document.getElementById("recordCount");

const formTitle = document.getElementById("formTitle");
const formMode = document.getElementById("formMode");
const submitBtn = document.getElementById("submitBtn");
const cancelEdit = document.getElementById("cancelEdit");
const exportBtn = document.getElementById("exportBtn");

// Load saved data safely
function loadStudents() {
  try {
    const saved = localStorage.getItem("studentRecords");
    const parsed = saved ? JSON.parse(saved) : [];

    if (!Array.isArray(parsed)) return [];

    return parsed.filter(student =>
      student &&
      typeof student.id === "string" &&
      typeof student.name === "string" &&
      typeof student.roll === "string" &&
      typeof student.course === "string" &&
      typeof student.email === "string" &&
      typeof student.phone === "string" &&
      ["Active", "Inactive"].includes(student.status)
    );
  } catch (error) {
    console.error("Could not load saved students:", error);
    return [];
  }
}

let students = loadStudents();
let editingId = null;

// Save records in browser localStorage
function saveStudents() {
  try {
    localStorage.setItem(
      "studentRecords",
      JSON.stringify(students)
    );
    return true;
  } catch (error) {
    console.error("Could not save students:", error);
    showMessage(
      "Data save nahi hua. Browser storage check karein.",
      "error"
    );
    return false;
  }
}

function showMessage(text, type = "success") {
  message.textContent = text;
  message.className = "message " + type;
}

function clearMessage() {
  message.textContent = "";
  message.className = "message";
}

// Reset form to Add Student mode
function resetForm() {
  form.reset();
  editingId = null;

  formTitle.textContent = "Add New Student";
  formMode.textContent = "NEW RECORD";
  submitBtn.textContent = "+ Add Student";
  cancelEdit.classList.add("hidden");
}

// Update dashboard statistics
function renderStats() {
  totalStudents.textContent = students.length;

  activeStudents.textContent = students.filter(
    student => student.status === "Active"
  ).length;

  const courses = new Set(
    students.map(student => student.course)
  );

  totalCourses.textContent = courses.size;
}

// Create a table cell safely
function createCell(text) {
  const td = document.createElement("td");
  td.textContent = text;
  return td;
}

// Build one student's table row
function createStudentRow(student) {
  const tr = document.createElement("tr");

  // Student name and email
  const studentCell = document.createElement("td");
  const studentInfo = document.createElement("div");
  studentInfo.className = "student-cell";

  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.textContent = student.name.trim().charAt(0).toUpperCase();

  const details = document.createElement("div");

  const name = document.createElement("div");
  name.className = "student-name";
  name.textContent = student.name;

  const email = document.createElement("div");
  email.className = "student-email";
  email.textContent = student.email;

  details.append(name, email);
  studentInfo.append(avatar, details);
  studentCell.appendChild(studentInfo);

  // Roll number and course
  const rollCell = createCell(student.roll);
  const courseCell = createCell(student.course);

  // Contact number
  const phoneCell = createCell(student.phone);
  phoneCell.className = "contact-phone";

  // Status badge
  const statusCell = document.createElement("td");
  const badge = document.createElement("span");

  badge.className = "status " +
    (student.status === "Active"
      ? "status-active"
      : "status-inactive");

  badge.textContent = student.status;
  statusCell.appendChild(badge);

  // Action buttons
  const actionCell = document.createElement("td");
  const actions = document.createElement("div");
  actions.className = "actions";

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "action-btn edit-btn";
  editBtn.textContent = "Edit";
  editBtn.dataset.action = "edit";
  editBtn.dataset.id = student.id;
  editBtn.setAttribute("aria-label", "Edit " + student.name);

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "action-btn delete-btn";
  deleteBtn.textContent = "Delete";
  deleteBtn.dataset.action = "delete";
  deleteBtn.dataset.id = student.id;
  deleteBtn.setAttribute("aria-label", "Delete " + student.name);

  actions.append(editBtn, deleteBtn);
  actionCell.appendChild(actions);

  tr.append(
    studentCell,
    rollCell,
    courseCell,
    phoneCell,
    statusCell,
    actionCell
  );

  return tr;
}

// Search and filter student records
function renderStudents() {
  const query = searchInput.value.trim().toLowerCase();
  const selectedStatus = statusFilter.value;

  const filteredStudents = students.filter(student => {
    const searchableText = [
      student.name,
      student.roll,
      student.course,
      student.email,
      student.phone
    ].join(" ").toLowerCase();

    const matchesSearch = searchableText.includes(query);

    const matchesStatus =
      selectedStatus === "All" ||
      student.status === selectedStatus;

    return matchesSearch && matchesStatus;
  });

  tableBody.replaceChildren();

  filteredStudents.forEach(student => {
    tableBody.appendChild(createStudentRow(student));
  });

  emptyState.classList.toggle(
    "hidden",
    filteredStudents.length > 0
  );

  recordCount.textContent =
    filteredStudents.length + " of " + students.length + " records";

  renderStats();
}

// Add a new student or update an existing one
form.addEventListener("submit", function (event) {
  event.preventDefault();
  clearMessage();

  if (!form.reportValidity()) return;

  const student = {
    name: document.getElementById("name").value.trim(),
    roll: document.getElementById("roll").value.trim(),
    course: document.getElementById("course").value,
    email: document.getElementById("email").value.trim(),
    phone: document.getElementById("phone").value.trim(),
    gender: document.getElementById("gender").value,
    status: document.getElementById("status").value
  };

  if (Object.values(student).some(value => value === "")) {
    showMessage("Please saari required details bharein.", "error");
    return;
  }

  // Prevent duplicate roll numbers
  const duplicate = students.some(item =>
    item.roll.toLowerCase() === student.roll.toLowerCase() &&
    item.id !== editingId
  );

  if (duplicate) {
    showMessage("Ye roll number pehle se registered hai.", "error");
    document.getElementById("roll").focus();
    return;
  }

  if (editingId !== null) {
    const index = students.findIndex(
      item => item.id === editingId
    );

    if (index === -1) {
      showMessage("Student record nahi mila.", "error");
      resetForm();
      return;
    }

    students[index] = {
      ...students[index],
      ...student
    };

    if (!saveStudents()) return;

    resetForm();
    renderStudents();
    showMessage("Student record successfully updated!");
  } else {
    const newStudent = {
      id: (crypto.randomUUID
        ? crypto.randomUUID()
        : Date.now() + "-" + Math.random().toString(16).slice(2)),
      ...student
    };

    students.push(newStudent);

    if (!saveStudents()) {
      students.pop();
      return;
    }

    resetForm();
    renderStudents();
    showMessage("New student successfully added!");
  }
});

// Handle Edit and Delete using event delegation
tableBody.addEventListener("click", function (event) {
  const button = event.target.closest("button[data-action]");

  if (!button) return;

  const id = button.dataset.id;
  const action = button.dataset.action;

  const student = students.find(item => item.id === id);

  if (!student) {
    showMessage("Student record nahi mila.", "error");
    return;
  }

  if (action === "edit") {
    editingId = id;

    document.getElementById("name").value = student.name;
    document.getElementById("roll").value = student.roll;
    document.getElementById("course").value = student.course;
    document.getElementById("email").value = student.email;
    document.getElementById("phone").value = student.phone;
    document.getElementById("gender").value = student.gender;
    document.getElementById("status").value = student.status;

    formTitle.textContent = "Edit Student";
    formMode.textContent = "EDITING RECORD";
    submitBtn.textContent = "Save Changes";
    cancelEdit.classList.remove("hidden");

    clearMessage();
    document.getElementById("name").focus();

    document.getElementById("formPanel").scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }

  if (action === "delete") {
    const confirmed = confirm(
      "Kya aap " + student.name + " ka record delete karna chahte hain?"
    );

    if (!confirmed) return;

    const previousStudents = students;
    students = students.filter(item => item.id !== id);

    if (!saveStudents()) {
      students = previousStudents;
      return;
    }

    if (editingId === id) resetForm();

    renderStudents();
    showMessage("Student record deleted successfully!");
  }
});

// Cancel editing
cancelEdit.addEventListener("click", function () {
  resetForm();
  clearMessage();
});

// Live search and status filter
searchInput.addEventListener("input", renderStudents);
statusFilter.addEventListener("change", renderStudents);

// Export all records as CSV
exportBtn.addEventListener("click", function () {
  if (students.length === 0) {
    showMessage("Export karne ke liye koi student record nahi hai.", "error");
    return;
  }

  const headers = [
    "Name", "Roll Number", "Course", "Email",
    "Phone", "Gender", "Status"
  ];

  // Protect CSV fields and spreadsheet formula injection
  function csvValue(value) {
    let text = String(value ?? "");

    if (/^[\s]*[=+\-@\t\r]/.test(text)) {
      text = "'" + text;
    }

    return '"' + text.replace(/"/g, '""') + '"';
  }

  const rows = students.map(student => [
    student.name,
    student.roll,
    student.course,
    student.email,
    student.phone,
    student.gender,
    student.status
  ]);

  const csv = [headers, ...rows]
    .map(row => row.map(csvValue).join(","))
    .join("\r\n");

  const blob = new Blob(
    ["\uFEFF" + csv],
    { type: "text/csv;charset=utf-8;" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "student-records.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);

  showMessage("Student records CSV mein export ho gaye!");
});

// Initial page render
renderStudents();
