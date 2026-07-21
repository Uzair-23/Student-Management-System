const STORAGE_KEY = 'student-management-system-records';

const form = document.getElementById('studentForm');
const studentIdInput = document.getElementById('studentId');
const studentNameInput = document.getElementById('studentName');
const rollNumberInput = document.getElementById('rollNumber');
const departmentInput = document.getElementById('department');
const yearInput = document.getElementById('year');
const marksInput = document.getElementById('marks');
const clearBtn = document.getElementById('clearBtn');
const formMessage = document.getElementById('formMessage');
const formModeBadge = document.getElementById('formModeBadge');
const searchInput = document.getElementById('searchInput');
const departmentFilter = document.getElementById('departmentFilter');
const sortBy = document.getElementById('sortBy');
const studentTableBody = document.getElementById('studentTableBody');
const emptyState = document.getElementById('emptyState');
const tableCount = document.getElementById('tableCount');
const totalStudents = document.getElementById('totalStudents');
const averageMarks = document.getElementById('averageMarks');
const highestMarks = document.getElementById('highestMarks');
const lowestMarks = document.getElementById('lowestMarks');

let students = loadStudents();
let editingId = null;

// Load records from localStorage and normalize the shape for consistent rendering.
function loadStudents() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const parsed = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed)
      ? parsed.map((student) => ({
          id: Number(student.id),
          name: String(student.name || ''),
          rollNumber: String(student.rollNumber || ''),
          department: String(student.department || ''),
          year: String(student.year || ''),
          marks: Number(student.marks) || 0,
          createdAt: Number(student.createdAt) || Date.now(),
        }))
      : [];
  } catch (error) {
    console.error('Unable to load saved student data.', error);
    return [];
  }
}

function saveStudents() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
}

function normalizeText(value) {
  return String(value).trim().toLowerCase();
}

function formatYear(year) {
  const yearMap = {
    1: '1st Year',
    2: '2nd Year',
    3: '3rd Year',
    4: '4th Year',
  };

  return yearMap[String(year)] || year || '-';
}

function getGrade(marks) {
  if (marks >= 90) return 'A+';
  if (marks >= 80) return 'A';
  if (marks >= 70) return 'B';
  if (marks >= 60) return 'C';
  if (marks >= 50) return 'D';
  return 'Fail';
}

function getFilteredStudents() {
  const searchTerm = normalizeText(searchInput.value);
  const departmentValue = departmentFilter.value;
  const sortValue = sortBy.value;

  const filtered = students.filter((student) => {
    const matchesSearch =
      !searchTerm ||
      normalizeText(student.name).includes(searchTerm) ||
      normalizeText(student.rollNumber).includes(searchTerm);
    const matchesDepartment = departmentValue === 'all' || student.department === departmentValue;
    return matchesSearch && matchesDepartment;
  });

  const sorted = [...filtered].sort((first, second) => {
    if (sortValue === 'marks-desc') return second.marks - first.marks;
    if (sortValue === 'marks-asc') return first.marks - second.marks;
    if (sortValue === 'name-asc') return first.name.localeCompare(second.name);
    if (sortValue === 'name-desc') return second.name.localeCompare(first.name);
    return second.createdAt - first.createdAt;
  });

  return sorted;
}

function updateStatistics() {
  const count = students.length;
  const marks = students.map((student) => student.marks);
  const total = marks.reduce((sum, value) => sum + value, 0);
  const average = count ? total / count : 0;
  const highest = count ? Math.max(...marks) : 0;
  const lowest = count ? Math.min(...marks) : 0;

  totalStudents.textContent = String(count);
  averageMarks.textContent = average.toFixed(1);
  highestMarks.textContent = String(highest);
  lowestMarks.textContent = String(lowest);
}

function setMessage(text, type = '') {
  formMessage.textContent = text;
  formMessage.classList.remove('is-error', 'is-success');
  if (type) {
    formMessage.classList.add(type === 'error' ? 'is-error' : 'is-success');
  }
}

function setFormMode(isEditing) {
  formModeBadge.textContent = isEditing ? 'Edit mode' : 'Create mode';
  form.querySelector('.btn--primary').textContent = isEditing ? 'Update Student' : 'Add Student';
}

function resetForm(options = {}) {
  const { keepMessage = false } = options;
  form.reset();
  studentIdInput.value = '';
  editingId = null;
  setFormMode(false);
  if (!keepMessage) {
    setMessage('');
  }
}

function validateStudent(formData) {
  const name = formData.name.trim();
  const rollNumber = formData.rollNumber.trim();
  const department = formData.department.trim();
  const year = formData.year.trim();
  const marks = Number(formData.marks);

  if (!name || !rollNumber || !department || !year || formData.marks === '') {
    return 'Please fill in all fields.';
  }

  if (Number.isNaN(marks) || marks < 0 || marks > 100) {
    return 'Marks must be between 0 and 100.';
  }

  const duplicate = students.find(
    (student) => normalizeText(student.rollNumber) === normalizeText(rollNumber) && student.id !== editingId
  );

  if (duplicate) {
    return 'Duplicate roll number is not allowed.';
  }

  return '';
}

function renderStudents() {
  const visibleStudents = getFilteredStudents();
  studentTableBody.innerHTML = '';

  emptyState.classList.toggle('is-visible', students.length === 0);
  tableCount.textContent = `${visibleStudents.length} record${visibleStudents.length === 1 ? '' : 's'}`;

  if (!visibleStudents.length) {
    if (students.length === 0) {
      emptyState.querySelector('h4').textContent = 'No student records yet';
      emptyState.querySelector('p').textContent = 'Add a student to see statistics, grades, and the full management workflow.';
    } else {
      emptyState.querySelector('h4').textContent = 'No matching students found';
      emptyState.querySelector('p').textContent = 'Try a different search term, department, or sort option.';
      emptyState.classList.add('is-visible');
    }
    return;
  }

  emptyState.classList.remove('is-visible');

  visibleStudents.forEach((student, index) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${index + 1}</td>
      <td>${student.name}</td>
      <td>${student.rollNumber}</td>
      <td>${student.department}</td>
      <td>${formatYear(student.year)}</td>
      <td>${student.marks}</td>
      <td><span class="grade-pill">${getGrade(student.marks)}</span></td>
      <td>
        <div class="actions">
          <button type="button" class="action-btn action-btn--edit" data-action="edit" data-id="${student.id}">Edit</button>
          <button type="button" class="action-btn action-btn--delete" data-action="delete" data-id="${student.id}">Delete</button>
        </div>
      </td>
    `;
    studentTableBody.appendChild(row);
  });
}

function populateForm(student) {
  studentIdInput.value = String(student.id);
  studentNameInput.value = student.name;
  rollNumberInput.value = student.rollNumber;
  departmentInput.value = student.department;
  yearInput.value = student.year;
  marksInput.value = student.marks;
  editingId = student.id;
  setFormMode(true);
  setMessage('Editing selected student.', 'success');
}

function handleSubmit(event) {
  event.preventDefault();

  const formData = {
    name: studentNameInput.value,
    rollNumber: rollNumberInput.value,
    department: departmentInput.value,
    year: yearInput.value,
    marks: marksInput.value,
  };

  const validationError = validateStudent(formData);
  if (validationError) {
    setMessage(validationError, 'error');
    return;
  }

  const studentRecord = {
    id: editingId ?? Date.now(),
    name: formData.name.trim(),
    rollNumber: formData.rollNumber.trim(),
    department: formData.department,
    year: formData.year,
    marks: Number(formData.marks),
    createdAt: editingId ? students.find((student) => student.id === editingId)?.createdAt || Date.now() : Date.now(),
  };

  if (editingId) {
    students = students.map((student) => (student.id === editingId ? studentRecord : student));
    setMessage('Student record updated successfully.', 'success');
  } else {
    students = [studentRecord, ...students];
    setMessage('Student record added successfully.', 'success');
  }

  saveStudents();
  resetForm({ keepMessage: true });
  updateStatistics();
  renderStudents();
}

function handleTableAction(event) {
  const button = event.target.closest('button[data-action]');
  if (!button) return;

  const studentId = Number(button.dataset.id);
  const student = students.find((item) => item.id === studentId);
  if (!student) return;

  if (button.dataset.action === 'edit') {
    populateForm(student);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  const confirmed = window.confirm(`Delete ${student.name}? This action cannot be undone.`);
  if (!confirmed) return;

  students = students.filter((item) => item.id !== studentId);
  saveStudents();
  if (editingId === studentId) {
    resetForm();
  }
  setMessage('Student record deleted.', 'success');
  updateStatistics();
  renderStudents();
}

form.addEventListener('submit', handleSubmit);
clearBtn.addEventListener('click', resetForm);
studentTableBody.addEventListener('click', handleTableAction);
searchInput.addEventListener('input', renderStudents);
departmentFilter.addEventListener('change', renderStudents);
sortBy.addEventListener('change', renderStudents);

updateStatistics();
renderStudents();
