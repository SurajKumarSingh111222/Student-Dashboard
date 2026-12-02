/* ============================================
   STUDENT DASHBOARD - MULTI USER VERSION
   ============================================ */

// SESSION CHECK
function getSession() {
    try {
        return JSON.parse(localStorage.getItem('acadtrack_session'));
    } catch (e) {
        return null;
    }
}

var CURRENT_SESSION = getSession();

if (!CURRENT_SESSION) {
    window.location.href = 'index.html';
} else if (CURRENT_SESSION.role === 'admin') {
    window.location.href = 'admin.html';
}

var CURRENT_USER_ID = CURRENT_SESSION ? CURRENT_SESSION.id : null;

// DATA MANAGER (User Specific)
var DataManager = {
    getKey: function (key) {
        return 'acadtrack_' + CURRENT_USER_ID + '_' + key;
    },
    get: function (key) {
        try {
            var data = localStorage.getItem(this.getKey(key));
            return data ? JSON.parse(data) : null;
        } catch (e) {
            return null;
        }
    },
    set: function (key, value) {
        try {
            localStorage.setItem(this.getKey(key), JSON.stringify(value));
        } catch (e) {
            console.error('Storage error:', e);
        }
    },
    generateId: function () {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }
};

// APP STATE
var AppState = {
    profile: DataManager.get('profile') || {},
    subjects: DataManager.get('subjects') || [],
    marks: DataManager.get('marks') || [],
    attendance: DataManager.get('attendance') || [],
    assignments: DataManager.get('assignments') || [],
    activities: DataManager.get('activities') || [],
    theme: localStorage.getItem('acadtrack_theme') || 'light'
};

// TOAST
function showToast(message, type) {
    type = type || 'info';
    var container = document.getElementById('toastContainer');
    if (!container) return;
    var toast = document.createElement('div');
    toast.className = 'toast ' + type;
    var icons = { success: 'check-circle', error: 'exclamation-circle', info: 'info-circle', warning: 'exclamation-triangle' };
    toast.innerHTML = '<i class="fas fa-' + icons[type] + '"></i> ' + message;
    container.appendChild(toast);
    setTimeout(function () {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100px)';
        setTimeout(function () { toast.remove(); }, 300);
    }, 3000);
}

// UTILITIES
function addActivity(text, icon) {
    icon = icon || 'blue';
    var activity = {
        id: DataManager.generateId(),
        text: text,
        icon: icon,
        time: new Date().toISOString()
    };
    AppState.activities.unshift(activity);
    if (AppState.activities.length > 50) AppState.activities.pop();
    DataManager.set('activities', AppState.activities);
}

function getGrade(percentage) {
    if (percentage >= 90) return { grade: 'A+', points: 10, cls: 'excellent' };
    if (percentage >= 80) return { grade: 'A', points: 9, cls: 'excellent' };
    if (percentage >= 70) return { grade: 'B+', points: 8, cls: 'good' };
    if (percentage >= 60) return { grade: 'B', points: 7, cls: 'good' };
    if (percentage >= 50) return { grade: 'C+', points: 6, cls: 'average' };
    if (percentage >= 40) return { grade: 'C', points: 5, cls: 'average' };
    if (percentage >= 33) return { grade: 'D', points: 4, cls: 'poor' };
    return { grade: 'F', points: 0, cls: 'poor' };
}

function formatDate(dateStr) {
    var d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function timeAgo(dateStr) {
    var now = new Date();
    var d = new Date(dateStr);
    var diff = Math.floor((now - d) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
    if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
    return Math.floor(diff / 86400) + 'd ago';
}

function getSubjectAverage(subjectId) {
    var subjectMarks = [];
    for (var i = 0; i < AppState.marks.length; i++) {
        if (AppState.marks[i].subjectId === subjectId) subjectMarks.push(AppState.marks[i]);
    }
    if (subjectMarks.length === 0) return 0;
    var totalPerc = 0;
    for (var j = 0; j < subjectMarks.length; j++) {
        totalPerc += (subjectMarks[j].obtained / subjectMarks[j].outOf) * 100;
    }
    return totalPerc / subjectMarks.length;
}

function getSubjectAttendance(subjectId) {
    var records = [];
    for (var i = 0; i < AppState.attendance.length; i++) {
        if (AppState.attendance[i].subjectId === subjectId) records.push(AppState.attendance[i]);
    }
    if (records.length === 0) return null;
    var present = 0;
    for (var j = 0; j < records.length; j++) {
        if (records[j].status === 'present' || records[j].status === 'late') present++;
    }
    return (present / records.length) * 100;
}

function updateSubjectDropdowns() {
    var ids = ['marksSubject', 'attendanceSubject', 'assignmentSubject'];
    for (var i = 0; i < ids.length; i++) {
        var sel = document.getElementById(ids[i]);
        if (!sel) continue;
        var val = sel.value;
        sel.innerHTML = '<option value="">Choose a subject</option>';
        for (var j = 0; j < AppState.subjects.length; j++) {
            var s = AppState.subjects[j];
            sel.innerHTML += '<option value="' + s.id + '">' + s.name + ' (' + (s.code || s.type) + ')</option>';
        }
        sel.value = val;
    }
}

// THEME
function initTheme() {
    document.documentElement.setAttribute('data-theme', AppState.theme);
    updateThemeButton();
}

function toggleTheme() {
    AppState.theme = AppState.theme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', AppState.theme);
    localStorage.setItem('acadtrack_theme', AppState.theme);
    updateThemeButton();
    updateAllCharts();
}

function updateThemeButton() {
    var btn = document.getElementById('themeToggle');
    if (AppState.theme === 'dark') {
        btn.innerHTML = '<i class="fas fa-sun"></i><span>Light Mode</span>';
    } else {
        btn.innerHTML = '<i class="fas fa-moon"></i><span>Dark Mode</span>';
    }
}

// NAVIGATION
function initNavigation() {
    var links = document.querySelectorAll('.nav-link');
    for (var i = 0; i < links.length; i++) {
        links[i].addEventListener('click', function (e) {
            e.preventDefault();
            navigateTo(this.getAttribute('data-section'));
        });
    }
}

function navigateTo(sectionName) {
    var links = document.querySelectorAll('.nav-link');
    for (var i = 0; i < links.length; i++) links[i].classList.remove('active');
    var activeLink = document.querySelector('.nav-link[data-section="' + sectionName + '"]');
    if (activeLink) activeLink.classList.add('active');

    var sections = document.querySelectorAll('.section');
    for (var j = 0; j < sections.length; j++) sections[j].classList.remove('active');
    var activeSection = document.getElementById('section-' + sectionName);
    if (activeSection) activeSection.classList.add('active');

    document.getElementById('sidebar').classList.remove('active');
    refreshSection(sectionName);
}

function refreshSection(name) {
    switch (name) {
        case 'dashboard': renderDashboard(); break;
        case 'profile': loadProfile(); break;
        case 'subjects': renderSubjects(); break;
        case 'marks': renderMarks(); break;
        case 'attendance': renderAttendance(); break;
        case 'assignments': renderAssignments(); break;
        case 'performance': renderPerformance(); break;
    }
}

// SIDEBAR
function initSidebar() {
    document.getElementById('menuToggle').addEventListener('click', function () {
        document.getElementById('sidebar').classList.toggle('active');
    });
    document.getElementById('sidebarClose').addEventListener('click', function () {
        document.getElementById('sidebar').classList.remove('active');
    });
}

// PROFILE
function initProfile() {
    document.getElementById('profileForm').addEventListener('submit', function (e) {
        e.preventDefault();
        saveProfile();
    });
    document.getElementById('avatarInput').addEventListener('change', handleAvatarUpload);
    loadProfile();
}

function loadProfile() {
    var p = AppState.profile;
    document.getElementById('studentName').value = p.name || '';
    document.getElementById('rollNumber').value = p.rollNumber || '';
    document.getElementById('studentEmail').value = p.email || '';
    document.getElementById('studentPhone').value = p.phone || '';
    document.getElementById('collegeName').value = p.college || '';
    document.getElementById('branch').value = p.branch || '';
    document.getElementById('semester').value = p.semester || '';
    document.getElementById('academicYear').value = p.academicYear || '';
    if (p.avatar) {
        var img = document.getElementById('profileImage');
        img.src = p.avatar;
        img.style.display = 'block';
        document.getElementById('profileIcon').style.display = 'none';
    }
}

function saveProfile() {
    AppState.profile.name = document.getElementById('studentName').value;
    AppState.profile.rollNumber = document.getElementById('rollNumber').value;
    AppState.profile.email = document.getElementById('studentEmail').value;
    AppState.profile.phone = document.getElementById('studentPhone').value;
    AppState.profile.college = document.getElementById('collegeName').value;
    AppState.profile.branch = document.getElementById('branch').value;
    AppState.profile.semester = document.getElementById('semester').value;
    AppState.profile.academicYear = document.getElementById('academicYear').value;
    DataManager.set('profile', AppState.profile);
    addActivity('Profile updated', 'blue');
    showToast('Profile saved successfully!', 'success');
    updateGreeting();
}

function handleAvatarUpload(e) {
    var file = e.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function (ev) {
        AppState.profile.avatar = ev.target.result;
        DataManager.set('profile', AppState.profile);
        var img = document.getElementById('profileImage');
        img.src = ev.target.result;
        img.style.display = 'block';
        document.getElementById('profileIcon').style.display = 'none';
        showToast('Avatar updated!', 'success');
    };
    reader.readAsDataURL(file);
}

function updateGreeting() {
    var hour = new Date().getHours();
    var greeting = 'Good evening';
    if (hour < 12) greeting = 'Good morning';
    else if (hour < 17) greeting = 'Good afternoon';
    var name = AppState.profile.name || CURRENT_SESSION.name || 'Student';
    document.getElementById('greetingText').textContent = greeting + ', ' + name + '! 👋';
    var topName = document.getElementById('topbarName');
    if (topName) topName.textContent = name;
}

// SUBJECTS
function initSubjects() {
    document.getElementById('addSubjectBtn').addEventListener('click', function () { openSubjectModal(); });
    document.getElementById('closeSubjectModal').addEventListener('click', function () { closeSubjectModal(); });
    document.getElementById('subjectForm').addEventListener('submit', handleSubjectSubmit);
    document.getElementById('subjectSearch').addEventListener('input', renderSubjects);
    document.getElementById('subjectFilter').addEventListener('change', renderSubjects);
    document.getElementById('subjectSort').addEventListener('change', renderSubjects);
    document.getElementById('subjectModal').addEventListener('click', function (e) {
        if (e.target === e.currentTarget) closeSubjectModal();
    });
}

function openSubjectModal(subjectId) {
    var modal = document.getElementById('subjectModal');
    var form = document.getElementById('subjectForm');
    var title = document.getElementById('subjectModalTitle');
    form.reset();
    document.getElementById('editSubjectId').value = '';

    if (subjectId) {
        var subject = null;
        for (var i = 0; i < AppState.subjects.length; i++) {
            if (AppState.subjects[i].id === subjectId) { subject = AppState.subjects[i]; break; }
        }
        if (subject) {
            title.innerHTML = '<i class="fas fa-edit"></i> Edit Subject';
            document.getElementById('editSubjectId').value = subject.id;
            document.getElementById('subjectName').value = subject.name;
            document.getElementById('subjectCode').value = subject.code;
            document.getElementById('subjectCredits').value = subject.credits;
            document.getElementById('subjectType').value = subject.type;
            document.getElementById('maxMarks').value = subject.maxMarks;
            document.getElementById('teacherName').value = subject.teacher || '';
        }
    } else {
        title.innerHTML = '<i class="fas fa-book"></i> Add Subject';
    }
    modal.classList.add('active');
}

function closeSubjectModal() {
    document.getElementById('subjectModal').classList.remove('active');
}

function handleSubjectSubmit(e) {
    e.preventDefault();
    var editId = document.getElementById('editSubjectId').value;
    var data = {
        name: document.getElementById('subjectName').value.trim(),
        code: document.getElementById('subjectCode').value.trim(),
        credits: parseInt(document.getElementById('subjectCredits').value),
        type: document.getElementById('subjectType').value,
        maxMarks: parseInt(document.getElementById('maxMarks').value),
        teacher: document.getElementById('teacherName').value.trim()
    };

    if (editId) {
        for (var i = 0; i < AppState.subjects.length; i++) {
            if (AppState.subjects[i].id === editId) {
                for (var key in data) AppState.subjects[i][key] = data[key];
                break;
            }
        }
        showToast('Subject updated!', 'success');
        addActivity('Updated subject: ' + data.name, 'blue');
    } else {
        data.id = DataManager.generateId();
        data.createdAt = new Date().toISOString();
        AppState.subjects.push(data);
        showToast('Subject added!', 'success');
        addActivity('Added new subject: ' + data.name, 'green');
    }

    DataManager.set('subjects', AppState.subjects);
    closeSubjectModal();
    renderSubjects();
    updateSubjectDropdowns();
}

function deleteSubject(id) {
    if (!confirm('Delete this subject? All related marks and attendance will also be removed.')) return;
    var name = '';
    var newSubjects = [];
    for (var i = 0; i < AppState.subjects.length; i++) {
        if (AppState.subjects[i].id === id) name = AppState.subjects[i].name;
        else newSubjects.push(AppState.subjects[i]);
    }
    AppState.subjects = newSubjects;

    var newMarks = [];
    for (var j = 0; j < AppState.marks.length; j++) {
        if (AppState.marks[j].subjectId !== id) newMarks.push(AppState.marks[j]);
    }
    AppState.marks = newMarks;

    var newAtt = [];
    for (var k = 0; k < AppState.attendance.length; k++) {
        if (AppState.attendance[k].subjectId !== id) newAtt.push(AppState.attendance[k]);
    }
    AppState.attendance = newAtt;

    DataManager.set('subjects', AppState.subjects);
    DataManager.set('marks', AppState.marks);
    DataManager.set('attendance', AppState.attendance);
    addActivity('Deleted subject: ' + name, 'red');
    showToast('Subject deleted!', 'warning');
    renderSubjects();
    updateSubjectDropdowns();
}

function renderSubjects() {
    var grid = document.getElementById('subjectsGrid');
    var search = document.getElementById('subjectSearch').value.toLowerCase();
    var filter = document.getElementById('subjectFilter').value;
    var sort = document.getElementById('subjectSort').value;

    var filtered = [];
    for (var i = 0; i < AppState.subjects.length; i++) {
        var s = AppState.subjects[i];
        var matchSearch = s.name.toLowerCase().indexOf(search) !== -1 || (s.code && s.code.toLowerCase().indexOf(search) !== -1);
        var matchFilter = filter === 'all' || s.type === filter;
        if (matchSearch && matchFilter) filtered.push(s);
    }

    filtered.sort(function (a, b) {
        if (sort === 'name') return a.name.localeCompare(b.name);
        if (sort === 'credits') return b.credits - a.credits;
        if (sort === 'marks') return getSubjectAverage(b.id) - getSubjectAverage(a.id);
        return 0;
    });

    if (filtered.length === 0) {
        grid.innerHTML = '<div class="empty-state"><i class="fas fa-book-open"></i><h3>' + (search ? 'No matching subjects' : 'No Subjects Added') + '</h3><p>' + (search ? 'Try different search terms' : 'Click "Add Subject" to get started') + '</p></div>';
        return;
    }

    var html = '';
    for (var j = 0; j < filtered.length; j++) {
        var sub = filtered[j];
        var avg = getSubjectAverage(sub.id);
        var att = getSubjectAttendance(sub.id);
        var gradeInfo = avg > 0 ? getGrade(avg) : null;

        html += '<div class="subject-card ' + sub.type + '">';
        html += '<div class="subject-card-header"><h3>' + sub.name + '</h3>';
        html += '<span class="subject-code">' + (sub.code || 'N/A') + '</span></div>';
        html += '<div class="subject-card-body">';
        html += '<div class="info-row"><span>Credits</span><span>' + sub.credits + '</span></div>';
        html += '<div class="info-row"><span>Type</span><span style="text-transform:capitalize">' + sub.type + '</span></div>';
        html += '<div class="info-row"><span>Avg Marks</span><span>' + (avg > 0 ? avg.toFixed(1) + '%' : '-') + '</span></div>';
        html += '<div class="info-row"><span>Attendance</span><span>' + (att !== null ? att.toFixed(1) + '%' : '-') + '</span></div>';
        if (gradeInfo) {
            html += '<div class="info-row"><span>Grade</span><span class="grade-badge ' + gradeInfo.cls + '">' + gradeInfo.grade + '</span></div>';
        }
        if (sub.teacher) {
            html += '<div class="info-row"><span>Teacher</span><span>' + sub.teacher + '</span></div>';
        }
        html += '</div>';
        html += '<div class="subject-card-actions">';
        html += '<button class="btn btn-primary btn-sm" onclick="openSubjectModal(\'' + sub.id + '\')"><i class="fas fa-edit"></i> Edit</button>';
        html += '<button class="btn btn-danger btn-sm" onclick="deleteSubject(\'' + sub.id + '\')"><i class="fas fa-trash"></i> Delete</button>';
        html += '</div></div>';
    }
    grid.innerHTML = html;
}

// MARKS
function initMarks() {
    document.getElementById('marksForm').addEventListener('submit', handleMarksSubmit);
}

function handleMarksSubmit(e) {
    e.preventDefault();
    var subjectId = document.getElementById('marksSubject').value;
    var examType = document.getElementById('examType').value;
    var obtained = parseFloat(document.getElementById('marksObtained').value);
    var outOf = parseFloat(document.getElementById('marksOutOf').value);

    if (!subjectId) { showToast('Please select a subject', 'error'); return; }
    if (obtained > outOf) { showToast('Marks cannot exceed max marks', 'error'); return; }

    AppState.marks.push({
        id: DataManager.generateId(),
        subjectId: subjectId,
        examType: examType,
        obtained: obtained,
        outOf: outOf,
        date: new Date().toISOString()
    });

    DataManager.set('marks', AppState.marks);
    var subName = '';
    for (var i = 0; i < AppState.subjects.length; i++) {
        if (AppState.subjects[i].id === subjectId) { subName = AppState.subjects[i].name; break; }
    }
    addActivity('Added marks for ' + subName + ': ' + obtained + '/' + outOf, 'purple');
    showToast('Marks saved!', 'success');
    document.getElementById('marksForm').reset();
    renderMarks();
}

function deleteMark(id) {
    var newMarks = [];
    for (var i = 0; i < AppState.marks.length; i++) {
        if (AppState.marks[i].id !== id) newMarks.push(AppState.marks[i]);
    }
    AppState.marks = newMarks;
    DataManager.set('marks', AppState.marks);
    showToast('Mark deleted', 'warning');
    renderMarks();
}

function renderMarks() {
    updateSubjectDropdowns();
    var tbody = document.getElementById('marksTableBody');
    if (AppState.marks.length === 0) {
        tbody.innerHTML = '<tr class="empty-row"><td colspan="6">No marks entered yet</td></tr>';
    } else {
        var html = '';
        for (var i = 0; i < AppState.marks.length; i++) {
            var m = AppState.marks[i];
            var subName = 'Unknown';
            for (var j = 0; j < AppState.subjects.length; j++) {
                if (AppState.subjects[j].id === m.subjectId) { subName = AppState.subjects[j].name; break; }
            }
            var perc = (m.obtained / m.outOf) * 100;
            var g = getGrade(perc);
            html += '<tr><td>' + subName + '</td>';
            html += '<td style="text-transform:capitalize">' + m.examType.replace(/([0-9])/g, ' $1') + '</td>';
            html += '<td>' + m.obtained + '/' + m.outOf + '</td>';
            html += '<td>' + perc.toFixed(1) + '%</td>';
            html += '<td><span class="grade-badge ' + g.cls + '">' + g.grade + '</span></td>';
            html += '<td><button class="btn btn-danger btn-sm btn-icon" onclick="deleteMark(\'' + m.id + '\')"><i class="fas fa-trash"></i></button></td></tr>';
        }
        tbody.innerHTML = html;
    }
    calculateOverallGrades();
}

function calculateOverallGrades() {
    if (AppState.marks.length === 0) {
        document.getElementById('calcPercentage').textContent = '0%';
        document.getElementById('calcCGPA').textContent = '0.00';
        document.getElementById('calcGrade').textContent = '-';
        return;
    }
    var totalCredits = 0, totalGP = 0, totalPerc = 0, subCount = 0;
    for (var i = 0; i < AppState.subjects.length; i++) {
        var avg = getSubjectAverage(AppState.subjects[i].id);
        if (avg > 0) {
            var g = getGrade(avg);
            totalCredits += AppState.subjects[i].credits;
            totalGP += g.points * AppState.subjects[i].credits;
            totalPerc += avg;
            subCount++;
        }
    }
    var overallPerc = subCount > 0 ? totalPerc / subCount : 0;
    var cgpa = totalCredits > 0 ? totalGP / totalCredits : 0;
    var overallGrade = getGrade(overallPerc);
    document.getElementById('calcPercentage').textContent = overallPerc.toFixed(1) + '%';
    document.getElementById('calcCGPA').textContent = cgpa.toFixed(2);
    document.getElementById('calcGrade').textContent = overallGrade.grade;
}

// ATTENDANCE
function initAttendance() {
    document.getElementById('attendanceForm').addEventListener('submit', handleAttendanceSubmit);
    document.getElementById('attendanceDate').valueAsDate = new Date();
}

function handleAttendanceSubmit(e) {
    e.preventDefault();
    var subjectId = document.getElementById('attendanceSubject').value;
    var date = document.getElementById('attendanceDate').value;
    var status = document.getElementById('attendanceStatus').value;
    if (!subjectId) { showToast('Please select a subject', 'error'); return; }

    var existing = null;
    for (var i = 0; i < AppState.attendance.length; i++) {
        if (AppState.attendance[i].subjectId === subjectId && AppState.attendance[i].date === date) {
            existing = AppState.attendance[i]; break;
        }
    }
    if (existing) {
        existing.status = status;
        showToast('Attendance updated!', 'info');
    } else {
        AppState.attendance.push({
            id: DataManager.generateId(), subjectId: subjectId, date: date, status: status, createdAt: new Date().toISOString()
        });
        showToast('Attendance marked!', 'success');
    }
    DataManager.set('attendance', AppState.attendance);
    var subName = '';
    for (var j = 0; j < AppState.subjects.length; j++) {
        if (AppState.subjects[j].id === subjectId) { subName = AppState.subjects[j].name; break; }
    }
    addActivity('Marked ' + status + ' for ' + subName, status === 'present' ? 'green' : 'orange');
    renderAttendance();
}

function quickMarkAttendance(subjectId, status) {
    var today = new Date().toISOString().split('T')[0];
    var existing = null;
    for (var i = 0; i < AppState.attendance.length; i++) {
        if (AppState.attendance[i].subjectId === subjectId && AppState.attendance[i].date === today) {
            existing = AppState.attendance[i]; break;
        }
    }
    if (existing) { existing.status = status; }
    else {
        AppState.attendance.push({
            id: DataManager.generateId(), subjectId: subjectId, date: today, status: status, createdAt: new Date().toISOString()
        });
    }
    DataManager.set('attendance', AppState.attendance);
    var subName = '';
    for (var j = 0; j < AppState.subjects.length; j++) {
        if (AppState.subjects[j].id === subjectId) { subName = AppState.subjects[j].name; break; }
    }
    showToast('Marked ' + status + ' for ' + subName, 'success');
    addActivity('Quick marked ' + status + ' for ' + subName, status === 'present' ? 'green' : 'orange');
    renderAttendance();
}

function renderAttendance() {
    updateSubjectDropdowns();
    var quickList = document.getElementById('quickAttendanceList');
    if (AppState.subjects.length === 0) {
        quickList.innerHTML = '<p class="no-data-msg">Add subjects first</p>';
    } else {
        var html = '';
        var today = new Date().toISOString().split('T')[0];
        for (var i = 0; i < AppState.subjects.length; i++) {
            var s = AppState.subjects[i];
            var todayRecord = null;
            for (var j = 0; j < AppState.attendance.length; j++) {
                if (AppState.attendance[j].subjectId === s.id && AppState.attendance[j].date === today) {
                    todayRecord = AppState.attendance[j]; break;
                }
            }
            var statusText = todayRecord ? ' (' + todayRecord.status + ')' : '';
            html += '<div class="quick-attendance-item"><span>' + s.name + statusText + '</span>';
            html += '<div class="quick-btn-group">';
            html += '<button class="quick-btn present" onclick="quickMarkAttendance(\'' + s.id + '\',\'present\')">P</button>';
            html += '<button class="quick-btn absent" onclick="quickMarkAttendance(\'' + s.id + '\',\'absent\')">A</button>';
            html += '<button class="quick-btn late" onclick="quickMarkAttendance(\'' + s.id + '\',\'late\')">L</button>';
            html += '</div></div>';
        }
        quickList.innerHTML = html;
    }

    var summaryGrid = document.getElementById('attendanceSummaryGrid');
    if (AppState.subjects.length === 0) {
        summaryGrid.innerHTML = '<p class="no-data-msg">No attendance data</p>';
    } else {
        var shtml = '';
        for (var k = 0; k < AppState.subjects.length; k++) {
            var sub = AppState.subjects[k];
            var records = [];
            for (var l = 0; l < AppState.attendance.length; l++) {
                if (AppState.attendance[l].subjectId === sub.id) records.push(AppState.attendance[l]);
            }
            var total = records.length;
            var present = 0, absent = 0;
            for (var m = 0; m < records.length; m++) {
                if (records[m].status === 'present' || records[m].status === 'late') present++;
                if (records[m].status === 'absent') absent++;
            }
            var perc = total > 0 ? (present / total) * 100 : 0;
            var barClass = perc >= 75 ? 'good' : perc >= 50 ? 'warning' : 'danger';
            shtml += '<div class="attendance-subject-summary"><h4>' + sub.name + '</h4>';
            shtml += '<div class="attendance-bar-container"><div class="attendance-bar ' + barClass + '" style="width:' + perc + '%"></div></div>';
            shtml += '<div class="attendance-stats"><span>' + perc.toFixed(1) + '%</span><span>P:' + present + ' | A:' + absent + ' | Total:' + total + '</span></div></div>';
        }
        summaryGrid.innerHTML = shtml;
    }
}

// ASSIGNMENTS
function initAssignments() {
    document.getElementById('addAssignmentBtn').addEventListener('click', function () { openAssignmentModal(); });
    document.getElementById('closeAssignmentModal').addEventListener('click', function () { closeAssignmentModal(); });
    document.getElementById('assignmentForm').addEventListener('submit', handleAssignmentSubmit);
    document.getElementById('assignmentSearch').addEventListener('input', renderAssignments);
    document.getElementById('assignmentFilter').addEventListener('change', renderAssignments);
    document.getElementById('assignmentModal').addEventListener('click', function (e) {
        if (e.target === e.currentTarget) closeAssignmentModal();
    });
}

function openAssignmentModal(assignmentId) {
    var modal = document.getElementById('assignmentModal');
    var form = document.getElementById('assignmentForm');
    var title = document.getElementById('assignmentModalTitle');
    form.reset();
    document.getElementById('editAssignmentId').value = '';
    updateSubjectDropdowns();

    if (assignmentId) {
        var a = null;
        for (var i = 0; i < AppState.assignments.length; i++) {
            if (AppState.assignments[i].id === assignmentId) { a = AppState.assignments[i]; break; }
        }
        if (a) {
            title.innerHTML = '<i class="fas fa-edit"></i> Edit Assignment';
            document.getElementById('editAssignmentId').value = a.id;
            document.getElementById('assignmentTitle').value = a.title;
            document.getElementById('assignmentSubject').value = a.subjectId;
            document.getElementById('assignmentDueDate').value = a.dueDate;
            document.getElementById('assignmentPriority').value = a.priority;
            document.getElementById('assignmentDescription').value = a.description || '';
        }
    } else {
        title.innerHTML = '<i class="fas fa-tasks"></i> Add Assignment';
    }
    modal.classList.add('active');
}

function closeAssignmentModal() {
    document.getElementById('assignmentModal').classList.remove('active');
}

function handleAssignmentSubmit(e) {
    e.preventDefault();
    var editId = document.getElementById('editAssignmentId').value;
    var data = {
        title: document.getElementById('assignmentTitle').value.trim(),
        subjectId: document.getElementById('assignmentSubject').value,
        dueDate: document.getElementById('assignmentDueDate').value,
        priority: document.getElementById('assignmentPriority').value,
        description: document.getElementById('assignmentDescription').value.trim()
    };

    if (editId) {
        for (var i = 0; i < AppState.assignments.length; i++) {
            if (AppState.assignments[i].id === editId) {
                for (var key in data) AppState.assignments[i][key] = data[key];
                break;
            }
        }
        showToast('Assignment updated!', 'success');
    } else {
        data.id = DataManager.generateId();
        data.completed = false;
        data.createdAt = new Date().toISOString();
        AppState.assignments.push(data);
        showToast('Assignment added!', 'success');
        addActivity('New assignment: ' + data.title, 'purple');
    }
    DataManager.set('assignments', AppState.assignments);
    closeAssignmentModal();
    renderAssignments();
}

function toggleAssignment(id) {
    for (var i = 0; i < AppState.assignments.length; i++) {
        if (AppState.assignments[i].id === id) {
            AppState.assignments[i].completed = !AppState.assignments[i].completed;
            DataManager.set('assignments', AppState.assignments);
            var a = AppState.assignments[i];
            addActivity((a.completed ? 'Completed' : 'Reopened') + ': ' + a.title, a.completed ? 'green' : 'orange');
            showToast(a.completed ? 'Assignment completed! 🎉' : 'Assignment reopened', a.completed ? 'success' : 'info');
            renderAssignments();
            break;
        }
    }
}

function deleteAssignment(id) {
    if (!confirm('Delete this assignment?')) return;
    var newArr = [];
    for (var i = 0; i < AppState.assignments.length; i++) {
        if (AppState.assignments[i].id !== id) newArr.push(AppState.assignments[i]);
    }
    AppState.assignments = newArr;
    DataManager.set('assignments', AppState.assignments);
    showToast('Assignment deleted', 'warning');
    renderAssignments();
}

function renderAssignments() {
    updateSubjectDropdowns();
    var container = document.getElementById('assignmentsList');
    var search = document.getElementById('assignmentSearch').value.toLowerCase();
    var filter = document.getElementById('assignmentFilter').value;
    var today = new Date().toISOString().split('T')[0];

    var filtered = [];
    for (var i = 0; i < AppState.assignments.length; i++) {
        var a = AppState.assignments[i];
        var matchSearch = a.title.toLowerCase().indexOf(search) !== -1;
        var matchFilter = true;
        if (filter === 'pending') matchFilter = !a.completed;
        else if (filter === 'completed') matchFilter = a.completed;
        else if (filter === 'overdue') matchFilter = !a.completed && a.dueDate < today;
        if (matchSearch && matchFilter) filtered.push(a);
    }

    filtered.sort(function (a, b) {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return new Date(a.dueDate) - new Date(b.dueDate);
    });

    if (filtered.length === 0) {
        container.innerHTML = '<div class="empty-state"><i class="fas fa-clipboard-list"></i><h3>' + (search ? 'No matching assignments' : 'No Assignments') + '</h3><p>' + (search ? 'Try different terms' : 'Click "Add Assignment" to add one') + '</p></div>';
        updateNotificationBadge();
        return;
    }

    var html = '';
    for (var j = 0; j < filtered.length; j++) {
        var item = filtered[j];
        var subName = 'Unknown';
        for (var k = 0; k < AppState.subjects.length; k++) {
            if (AppState.subjects[k].id === item.subjectId) { subName = AppState.subjects[k].name; break; }
        }
        var isOverdue = !item.completed && item.dueDate < today;
        var daysLeft = Math.ceil((new Date(item.dueDate) - new Date()) / 86400000);

        html += '<div class="assignment-card ' + (item.completed ? 'completed' : '') + '">';
        html += '<div class="assignment-checkbox ' + (item.completed ? 'checked' : '') + '" onclick="toggleAssignment(\'' + item.id + '\')"></div>';
        html += '<div class="assignment-info"><h4>' + item.title + '</h4>';
        html += '<div class="assignment-meta">';
        html += '<span><i class="fas fa-book"></i> ' + subName + '</span>';
        html += '<span><i class="fas fa-calendar"></i> ' + formatDate(item.dueDate) + '</span>';
        if (!item.completed) {
            if (isOverdue) html += '<span><span class="overdue-badge">OVERDUE</span></span>';
            else if (daysLeft === 0) html += '<span>⚠️ Due today</span>';
            else if (daysLeft > 0) html += '<span>' + daysLeft + ' days left</span>';
        }
        html += '</div></div>';
        html += '<span class="priority-badge ' + item.priority + '">' + item.priority + '</span>';
        html += '<div class="assignment-actions">';
        html += '<button class="btn btn-primary btn-sm btn-icon" onclick="openAssignmentModal(\'' + item.id + '\')"><i class="fas fa-edit"></i></button>';
        html += '<button class="btn btn-danger btn-sm btn-icon" onclick="deleteAssignment(\'' + item.id + '\')"><i class="fas fa-trash"></i></button>';
        html += '</div></div>';
    }
    container.innerHTML = html;
    updateNotificationBadge();
}

function updateNotificationBadge() {
    var today = new Date().toISOString().split('T')[0];
    var count = 0;
    for (var i = 0; i < AppState.assignments.length; i++) {
        if (!AppState.assignments[i].completed && AppState.assignments[i].dueDate <= today) count++;
    }
    var badge = document.getElementById('notifBadge');
    badge.textContent = count;
    badge.style.display = count > 0 ? 'block' : 'none';
}

// CHARTS
var chartInstances = {};

function getChartColors() {
    var isDark = AppState.theme === 'dark';
    return {
        text: isDark ? '#e2e8f0' : '#1a1a2e',
        grid: isDark ? '#2d2d50' : '#e5e7eb',
        bg: isDark ? '#1a1a35' : '#ffffff'
    };
}

function destroyChart(id) {
    if (chartInstances[id]) { chartInstances[id].destroy(); delete chartInstances[id]; }
}

var CHART_COLORS = ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444', '#ec4899', '#14b8a6', '#6366f1'];

// PERFORMANCE
function renderPerformance() {
    renderSubjectPerformanceChart();
    renderRadarChart();
    renderGradeDistChart();
    renderPerformanceTable();
}

function renderSubjectPerformanceChart() {
    var canvas = document.getElementById('subjectPerformanceChart');
    var msg = document.getElementById('perfChartMsg');
    destroyChart('subjectPerformance');
    var data = [];
    for (var i = 0; i < AppState.subjects.length; i++) {
        var subject = AppState.subjects[i];
        var average = getSubjectAverage(subject.id);
        if (average > 0) data.push({ name: subject.name, average: average });
    }
    if (!canvas || !window.Chart || data.length === 0) {
        if (msg) msg.style.display = 'block';
        return;
    }
    if (msg) msg.style.display = 'none';
    var colors = getChartColors();
    chartInstances.subjectPerformance = new Chart(canvas, {
        type: 'bar',
        data: {
            labels: data.map(function (item) { return item.name; }),
            datasets: [{ label: 'Average %', data: data.map(function (item) { return item.average.toFixed(1); }), backgroundColor: CHART_COLORS }]
        },
        options: { responsive: true, scales: { y: { beginAtZero: true, max: 100, ticks: { color: colors.text }, grid: { color: colors.grid } }, x: { ticks: { color: colors.text }, grid: { display: false } } }, plugins: { legend: { display: false } } }
    });
}

function renderRadarChart() {
    var canvas = document.getElementById('radarChart');
    var msg = document.getElementById('radarChartMsg');
    destroyChart('radar');
    var data = AppState.subjects.filter(function (subject) { return getSubjectAverage(subject.id) > 0; });
    if (!canvas || !window.Chart || data.length < 3) { if (msg) msg.style.display = 'block'; return; }
    if (msg) msg.style.display = 'none';
    chartInstances.radar = new Chart(canvas, { type: 'radar', data: { labels: data.map(function (s) { return s.name; }), datasets: [{ label: 'Performance %', data: data.map(function (s) { return getSubjectAverage(s.id).toFixed(1); }), backgroundColor: 'rgba(59,130,246,.2)', borderColor: CHART_COLORS[0] }] }, options: { responsive: true } });
}

function renderGradeDistChart() {
    var canvas = document.getElementById('gradeDistChart');
    var msg = document.getElementById('gradeDistChartMsg');
    destroyChart('gradeDist');
    var counts = {};
    AppState.subjects.forEach(function (subject) { var average = getSubjectAverage(subject.id); if (average > 0) { var grade = getGrade(average).grade; counts[grade] = (counts[grade] || 0) + 1; } });
    var labels = Object.keys(counts);
    if (!canvas || !window.Chart || labels.length === 0) { if (msg) msg.style.display = 'block'; return; }
    if (msg) msg.style.display = 'none';
    chartInstances.gradeDist = new Chart(canvas, { type: 'doughnut', data: { labels: labels, datasets: [{ data: labels.map(function (label) { return counts[label]; }), backgroundColor: CHART_COLORS }] }, options: { responsive: true } });
}

function renderPerformanceTable() {
    var body = document.getElementById('performanceTableBody');
    if (!body) return;
    body.innerHTML = '';
    AppState.subjects.forEach(function (subject) {
        var average = getSubjectAverage(subject.id);
        var grade = getGrade(average);
        body.innerHTML += '<tr><td>' + subject.name + '</td><td>' + (average ? average.toFixed(1) + '%' : '-') + '</td><td>' + (average ? grade.grade : '-') + '</td><td>' + (average ? grade.points : '-') + '</td></tr>';
    });
}

function calculateOverallGrades() {
    var total = 0, weighted = 0, credits = 0;
    AppState.subjects.forEach(function (subject) { var average = getSubjectAverage(subject.id); if (average > 0) { total += average * subject.credits; weighted += getGrade(average).points * subject.credits; credits += subject.credits; } });
    return { percentage: credits ? total / credits : 0, cgpa: credits ? weighted / credits : 0 };
}

function renderDashboard() { updateDashboardStats(); renderDashboardCharts(); renderActivityList(); }

function updateDashboardStats() {
    var grades = calculateOverallGrades();
    var attendance = AppState.attendance.length ? AppState.attendance.filter(function (r) { return r.status === 'present' || r.status === 'late'; }).length / AppState.attendance.length * 100 : 0;
    var completed = AppState.assignments.filter(function (a) { return a.completed; }).length;
    var setText = function (id, value) { var element = document.getElementById(id); if (element) element.textContent = value; };
    setText('totalSubjects', AppState.subjects.length); setText('overallPercentage', grades.percentage.toFixed(1) + '%'); setText('overallCGPA', grades.cgpa.toFixed(2)); setText('overallAttendance', attendance.toFixed(1) + '%'); setText('assignmentCompletion', AppState.assignments.length ? Math.round(completed / AppState.assignments.length * 100) + '%' : '0%');
}

function renderDashboardCharts() {
    var colors = getChartColors();
    [{ id: 'marksChart', key: 'marks', data: AppState.subjects.map(function (s) { return getSubjectAverage(s.id).toFixed(1); }) }, { id: 'attendanceChart', key: 'attendance', data: AppState.subjects.map(function (s) { return (getSubjectAttendance(s.id) || 0).toFixed(1); }) }].forEach(function (item) {
        destroyChart(item.key);
        var canvas = document.getElementById(item.id);
        if (!canvas || !window.Chart || !item.data.some(function (value) { return Number(value) > 0; })) return;
        chartInstances[item.key] = new Chart(canvas, { type: 'bar', data: { labels: AppState.subjects.map(function (s) { return s.name; }), datasets: [{ data: item.data, backgroundColor: CHART_COLORS }] }, options: { responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, max: 100, ticks: { color: colors.text }, grid: { color: colors.grid } } } } });
    });
    destroyChart('progress');
    var progressCanvas = document.getElementById('progressChart');
    if (progressCanvas && window.Chart && AppState.marks.length) chartInstances.progress = new Chart(progressCanvas, { type: 'line', data: { labels: AppState.marks.map(function (m) { return formatDate(m.date); }), datasets: [{ label: 'Marks %', data: AppState.marks.map(function (m) { return m.obtained / m.outOf * 100; }), borderColor: CHART_COLORS[0], fill: true }] }, options: { responsive: true } });
}

function renderActivityList() {
    var list = document.getElementById('activityList');
    if (!list) return;
    list.innerHTML = AppState.activities.length ? AppState.activities.slice(0, 10).map(function (activity) { return '<div class="activity-item"><i class="fas fa-circle ' + activity.icon + '"></i><span>' + activity.text + '</span><small>' + timeAgo(activity.time) + '</small></div>'; }).join('') : '<p class="no-data-msg">No recent activity</p>';
}

function updateAllCharts() { renderDashboardCharts(); renderPerformance(); }

function initGlobalSearch() {
    var input = document.getElementById('globalSearch');
    if (input) input.addEventListener('input', function () { var query = this.value.toLowerCase(); if (query) { navigateTo('subjects'); var subjectSearch = document.getElementById('subjectSearch'); if (subjectSearch) { subjectSearch.value = query; renderSubjects(); } } });
}

function initApp() {
    initTheme(); initNavigation(); initSidebar(); initProfile(); initSubjects(); initMarks(); initAttendance(); initAssignments(); initGlobalSearch(); updateGreeting(); renderDashboard();
    var logout = document.getElementById('logoutBtn'); if (logout) logout.addEventListener('click', function () { localStorage.removeItem('acadtrack_session'); window.location.href = 'index.html'; });
    var theme = document.getElementById('themeToggle'); if (theme) theme.addEventListener('click', toggleTheme);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initApp); else initApp();