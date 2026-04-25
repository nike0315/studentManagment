// --- Configuration ---
const ROOMS = [1, 2, 3, 4];
const START_HOUR = 9; // 9 AM
const END_HOUR = 21;  // 9 PM
const CAPACITY = 9;

let slots = JSON.parse(localStorage.getItem('insti_slots')) || [];
let faculty = JSON.parse(localStorage.getItem('insti_faculty')) || [];
let students = JSON.parse(localStorage.getItem('insti_students')) || [];
let activeSlotKey = null; // roomId-hour

// --- Initialization ---
function init() {
    if (slots.length === 0) {
        ROOMS.forEach(room => {
            for (let h = START_HOUR; h < END_HOUR; h++) {
                slots.push({
                    id: `${room}-${h}`,
                    room: room,
                    hour: h,
                    facultyId: null,
                    studentIds: []
                });
            }
        });
    }
    renderSlotGrid();
    renderFacultyList();
    renderStudentList();
}

// --- View Swapping ---
function switchView(view) {
    document.querySelectorAll('.content-section').forEach(s => s.style.display = 'none');
    document.querySelectorAll('.sidebar li').forEach(li => li.classList.remove('active'));
    
    document.getElementById(`${view}-view`).style.display = 'block';
    document.getElementById(`nav-${view}`).classList.add('active');
}

// --- Manager Logic: Faculty & Student CRUD ---
function addFaculty() {
    const name = document.getElementById('fac-name').value;
    const subject = document.getElementById('fac-subject').value;
    if (!name || !subject) return toast("Enter details", "red");
    
    faculty.push({ id: Date.now(), name, subject });
    save();
    renderFacultyList();
    document.getElementById('fac-name').value = '';
    document.getElementById('fac-subject').value = '';
}

function deleteFaculty(id) {
    faculty = faculty.filter(f => f.id !== id);
    // Cleanup slots assigned to this faculty
    slots.forEach(s => { if(s.facultyId == id) s.facultyId = null; });
    save();
    renderFacultyList();
    renderSlotGrid();
}

function addStudent() {
    const name = document.getElementById('stu-name').value;
    if (!name) return toast("Enter name", "red");
    students.push({ id: Date.now(), name });
    save();
    renderStudentList();
    document.getElementById('stu-name').value = '';
}

function deleteStudent(id) {
    students = students.filter(s => s.id !== id);
    // Remove student from all batches
    slots.forEach(s => { s.studentIds = s.studentIds.filter(sid => sid != id); });
    save();
    renderStudentList();
    renderSlotGrid();
}

// --- Slot Management ---
function renderSlotGrid() {
    const grid = document.getElementById('room-grid');
    grid.innerHTML = '';

    ROOMS.forEach(roomNum => {
        const roomCol = document.createElement('div');
        roomCol.className = 'room-column';
        roomCol.innerHTML = `<h3>Room ${roomNum}</h3>`;

        const roomSlots = slots.filter(s => s.room === roomNum);
        roomSlots.forEach(slot => {
            const fac = faculty.find(f => f.id == slot.facultyId);
            const count = slot.studentIds.length;
            let statusClass = 'available';
            if (count >= CAPACITY) statusClass = 'full';
            else if (count > 0) statusClass = 'filling';

            const card = document.createElement('div');
            card.className = `slot-card ${statusClass}`;
            card.onclick = () => openSlotModal(slot.id);
            card.innerHTML = `
                <h4>${slot.hour}:00 - ${slot.hour + 1}:00</h4>
                <p><strong>Sub:</strong> ${fac ? fac.subject : '---'}</p>
                <p><strong>Staff:</strong> ${fac ? fac.name : 'None'}</p>
                <p><strong>Students:</strong> ${count} / ${CAPACITY}</p>
            `;
            roomCol.appendChild(card);
        });
        grid.appendChild(roomCol);
    });
}

function openSlotModal(slotId) {
    activeSlotKey = slotId;
    const slot = slots.find(s => s.id === slotId);
    document.getElementById('modal-title').innerText = `Room ${slot.room} | Time ${slot.hour}:00`;
    
    // Faculty Dropdown
    const facDropdown = document.getElementById('modal-faculty-select');
    facDropdown.innerHTML = '<option value="">-- No Faculty --</option>' + 
        faculty.map(f => `<option value="${f.id}" ${slot.facultyId == f.id ? 'selected' : ''}>${f.name} (${f.subject})</option>`).join('');

    // Student Multi-select
    const stuList = document.getElementById('modal-student-list');
    stuList.innerHTML = students.map(s => `
        <div class="student-option">
            <input type="checkbox" value="${s.id}" ${slot.studentIds.includes(String(s.id)) ? 'checked' : ''}>
            ${s.name}
        </div>
    `).join('');

    document.getElementById('modal-overlay').style.display = 'flex';
}

function saveSlot() {
    const slot = slots.find(s => s.id === activeSlotKey);
    const selectedStudents = Array.from(document.querySelectorAll('#modal-student-list input:checked')).map(i => i.value);

    if (selectedStudents.length > CAPACITY) {
        return toast(`Max capacity is ${CAPACITY}`, "red");
    }

    slot.facultyId = document.getElementById('modal-faculty-select').value || null;
    slot.studentIds = selectedStudents;

    save();
    renderSlotGrid();
    closeModal();
    toast("Slot updated successfully", "green");
}

// --- Tables ---
function renderFacultyList() {
    document.getElementById('faculty-table-body').innerHTML = faculty.map(f => `
        <tr>
            <td>${f.name}</td>
            <td>${f.subject}</td>
            <td><button class="btn-danger" onclick="deleteFaculty(${f.id})">Delete</button></td>
        </tr>
    `).join('');
}

function renderStudentList() {
    document.getElementById('student-table-body').innerHTML = students.map(s => `
        <tr>
            <td>${s.name}</td>
            <td><button class="btn-danger" onclick="deleteStudent(${s.id})">Delete</button></td>
        </tr>
    `).join('');
}

// --- Utilities ---
function save() {
    localStorage.setItem('insti_slots', JSON.stringify(slots));
    localStorage.setItem('insti_faculty', JSON.stringify(faculty));
    localStorage.setItem('insti_students', JSON.stringify(students));
}

function closeModal() { document.getElementById('modal-overlay').style.display = 'none'; }

function toast(msg, color) {
    const t = document.getElementById('toast');
    t.innerText = msg;
    t.style.background = color === 'red' ? '#e74c3c' : '#2ecc71';
    t.style.display = 'block';
    setTimeout(() => t.style.display = 'none', 2500);
}

init();