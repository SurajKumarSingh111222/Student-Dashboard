/* ============================================
   ADMIN PANEL LOGIC
   ============================================ */

function showToast(message, type) {
    type = type || 'info';
    var container = document.getElementById('toastContainer');
    if (!container) return;
    var toast = document.createElement('div');
    toast.className = 'toast ' + type;
    var icons = {
        success: 'check-circle',
        error: 'exclamation-circle',
        info: 'info-circle',
        warning: 'exclamation-triangle'
    };
    toast.innerHTML = '<i class="fas fa-' + icons[type] + '"></i> ' + message;
    container.appendChild(toast);
    setTimeout(function () {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100px)';
        setTimeout(function () { toast.remove(); }, 300);
    }, 3000);
}

var AdminPanel = {

    init: function () {
        var session = this.getSession();
        if (!session || session.role !== 'admin') {
            window.location.href = 'index.html';
            return;
        }

        document.getElementById('adminName').textContent = session.name;
        document.getElementById('welcomeName').textContent = session.name;

        this.loadStats();
        this.loadStudents();
        this.bindEvents();
    },

    getSession: function () {
        try {
            return JSON.parse(localStorage.getItem('acadtrack_session'));
        } catch (e) {
            return null;
        }
    },

    getUsers: function () {
        try {
            return JSON.parse(localStorage.getItem('acadtrack_users')) || [];
        } catch (e) {
            return [];
        }
    },

    saveUsers: function (users) {
        localStorage.setItem('acadtrack_users', JSON.stringify(users));
    },

    getStudents: function () {
        var users = this.getUsers();
        var students = [];
        for (var i = 0; i < users.length; i++) {
            if (users[i].role === 'student') {
                students.push(users[i]);
            }
        }
        return students;
    },

    getStudentData: function (studentId, key) {
        try {
            var data = localStorage.getItem('acadtrack_' + studentId + '_' + key);
            return data ? JSON.parse(data) : null;
        } catch (e) {
            return null;
        }
    },

    getSubjectAverage: function (studentId, subjectId) {
        var marks = this.getStudentData(studentId, 'marks') || [];
        var subMarks = [];
        for (var i = 0; i < marks.length; i++) {
            if (marks[i].subjectId === subjectId) {
                subMarks.push(marks[i]);
            }
        }
        if (subMarks.length === 0) return 0;
        var total = 0;
        for (var j = 0; j < subMarks.length; j++) {
            total += (subMarks[j].obtained / subMarks[j].outOf) * 100;
        }
        return total / subMarks.length;
    },

    getStudentAvgPercentage: function (studentId) {
        var subjects = this.getStudentData(studentId, 'subjects') || [];
        if (subjects.length === 0) return 0;
        var total = 0;
        var count = 0;
        for (var i = 0; i < subjects.length; i++) {
            var avg = this.getSubjectAverage(studentId, subjects[i].id);
            if (avg > 0) {
                total += avg;
                count++;
            }
        }
        return count > 0 ? total / count : 0;
    },

    getStudentAttendance: function (studentId) {
        var attendance = this.getStudentData(studentId, 'attendance') || [];
        if (attendance.length === 0) return 0;
        var present = 0;
        for (var i = 0; i < attendance.length; i++) {
            if (attendance[i].status === 'present' || attendance[i].status === 'late') {
                present++;
            }
        }
        return (present / attendance.length) * 100;
    },

    loadStats: function () {
        var students = this.getStudents();
        document.getElementById('totalStudents').textContent = students.length;

        var totalSubjects = 0;
        var totalPercSum = 0;
        var studentsWithData = 0;

        for (var i = 0; i < students.length; i++) {
            var subjects = this.getStudentData(students[i].id, 'subjects') || [];
            totalSubjects += subjects.length;
            var avg = this.getStudentAvgPercentage(students[i].id);
            if (avg > 0) {
                totalPercSum += avg;
                studentsWithData++;
            }
        }

        document.getElementById('totalSubjectsAdmin').textContent = totalSubjects;

        var today = new Date().toDateString();
        var activeToday = 0;
        for (var j = 0; j < students.length; j++) {
            if (students[j].lastLogin && new Date(students[j].lastLogin).toDateString() === today) {
                activeToday++;
            }
        }
        document.getElementById('activeToday').textContent = activeToday;

        var avgPerf = studentsWithData > 0 ? totalPercSum / studentsWithData : 0;
        document.getElementById('avgPerformance').textContent = avgPerf.toFixed(1) + '%';
    },

    loadStudents: function () {
        var search = document.getElementById('studentSearch').value.toLowerCase();
        var students = this.getStudents();

        if (search) {
            var filtered = [];
            for (var i = 0; i < students.length; i++) {
                var s = students[i];
                if (s.name.toLowerCase().indexOf(search) !== -1 ||
                    s.username.toLowerCase().indexOf(search) !== -1 ||
                    s.email.toLowerCase().indexOf(search) !== -1 ||
                    (s.rollNumber && s.rollNumber.toLowerCase().indexOf(search) !== -1)) {
                    filtered.push(s);
                }
            }
            students = filtered;
        }

        var tbody = document.getElementById('studentsTableBody');

        if (students.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7"><div class="empty-state"><i class="fas fa-users-slash"></i><p>No students found</p></div></td></tr>';
            return;
        }

        var html = '';
        for (var j = 0; j < students.length; j++) {
            var stu = students[j];
            var subjects = this.getStudentData(stu.id, 'subjects') || [];
            var avgPerc = this.getStudentAvgPercentage(stu.id);
            var nameParts = stu.name.split(' ');
            var initials = '';
            for (var k = 0; k < Math.min(nameParts.length, 2); k++) {
                if (nameParts[k].length > 0) initials += nameParts[k][0];
            }
            initials = initials.toUpperCase();

            var lastLogin = 'Never';
            if (stu.lastLogin) {
                var d = new Date(stu.lastLogin);
                lastLogin = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
            }

            html += '<tr>';
            html += '<td><div class="student-name-cell">';
            html += '<div class="student-avatar-sm">' + initials + '</div>';
            html += '<div><div style="font-weight:600">' + stu.name + '</div>';
            html += '<div style="font-size:0.75rem;color:#6b7280">@' + stu.username + '</div></div>';
            html += '</div></td>';
            html += '<td>' + (stu.rollNumber || '-') + '</td>';
            html += '<td>' + stu.email + '</td>';
            html += '<td>' + subjects.length + '</td>';
            html += '<td>' + (avgPerc > 0 ? avgPerc.toFixed(1) + '%' : '-') + '</td>';
            html += '<td>' + lastLogin + '</td>';
            html += '<td><div class="action-btns">';
            html += '<button class="btn-action btn-view" onclick="AdminPanel.viewStudent(\'' + stu.id + '\')">';
            html += '<i class="fas fa-eye"></i> View</button>';
            html += '<button class="btn-action btn-delete" onclick="AdminPanel.deleteStudent(\'' + stu.id + '\')">';
            html += '<i class="fas fa-trash"></i> Delete</button>';
            html += '</div></td>';
            html += '</tr>';
        }

        tbody.innerHTML = html;
    },

    viewStudent: function (studentId) {
        var users = this.getUsers();
        var student = null;
        for (var i = 0; i < users.length; i++) {
            if (users[i].id === studentId) {
                student = users[i];
                break;
            }
        }
        if (!student) return;

        var profile = this.getStudentData(studentId, 'profile') || {};
        var subjects = this.getStudentData(studentId, 'subjects') || [];
        var marks = this.getStudentData(studentId, 'marks') || [];
        var attendance = this.getStudentData(studentId, 'attendance') || [];
        var assignments = this.getStudentData(studentId, 'assignments') || [];
        var avgPerc = this.getStudentAvgPercentage(studentId);
        var attPerc = this.getStudentAttendance(studentId);

        var completedAssign = 0;
        for (var j = 0; j < assignments.length; j++) {
            if (assignments[j].completed) completedAssign++;
        }

        var regDate = new Date(student.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
        var loginDate = student.lastLogin ? new Date(student.lastLogin).toLocaleString() : 'Never';

        var html = '';
        html += '<div class="detail-section-title">📋 Personal Information</div>';
        html += '<div class="detail-row"><span>Full Name</span><span>' + student.name + '</span></div>';
        html += '<div class="detail-row"><span>Username</span><span>@' + student.username + '</span></div>';
        html += '<div class="detail-row"><span>Email</span><span>' + student.email + '</span></div>';
        html += '<div class="detail-row"><span>Roll Number</span><span>' + (student.rollNumber || '-') + '</span></div>';
        html += '<div class="detail-row"><span>College</span><span>' + (profile.college || '-') + '</span></div>';
        html += '<div class="detail-row"><span>Branch</span><span>' + (profile.branch || '-') + '</span></div>';
        html += '<div class="detail-row"><span>Semester</span><span>' + (profile.semester ? 'Sem ' + profile.semester : '-') + '</span></div>';
        html += '<div class="detail-row"><span>Phone</span><span>' + (profile.phone || '-') + '</span></div>';

        html += '<div class="detail-section-title">📊 Academic Summary</div>';
        html += '<div class="detail-row"><span>📚 Subjects Enrolled</span><span>' + subjects.length + '</span></div>';
        html += '<div class="detail-row"><span>📝 Marks Records</span><span>' + marks.length + '</span></div>';
        html += '<div class="detail-row"><span>📊 Average Percentage</span><span>' + avgPerc.toFixed(1) + '%</span></div>';
        html += '<div class="detail-row"><span>🕐 Attendance</span><span>' + attPerc.toFixed(1) + '% (' + attendance.length + ' records)</span></div>';
        html += '<div class="detail-row"><span>✅ Assignments</span><span>' + completedAssign + '/' + assignments.length + ' completed</span></div>';

        html += '<div class="detail-section-title">🔐 Account Info</div>';
        html += '<div class="detail-row"><span>Registered</span><span>' + regDate + '</span></div>';
        html += '<div class="detail-row"><span>Last Login</span><span>' + loginDate + '</span></div>';

        if (subjects.length > 0) {
            html += '<div class="detail-section-title">📚 Subjects</div>';
            for (var k = 0; k < subjects.length; k++) {
                var subAvg = this.getSubjectAverage(studentId, subjects[k].id);
                html += '<div class="detail-row"><span>' + subjects[k].name + ' (' + (subjects[k].code || subjects[k].type) + ')</span>';
                html += '<span>' + (subAvg > 0 ? subAvg.toFixed(1) + '%' : 'No marks') + '</span></div>';
            }
        }

        document.getElementById('studentDetails').innerHTML = html;
        document.getElementById('viewModal').classList.add('active');
    },

    deleteStudent: function (studentId) {
        var users = this.getUsers();
        var student = null;
        for (var i = 0; i < users.length; i++) {
            if (users[i].id === studentId) {
                student = users[i];
                break;
            }
        }
        if (!student) return;

        if (!confirm('Delete student "' + student.name + '"?\n\nThis will PERMANENTLY delete ALL their data including subjects, marks, attendance, and assignments.')) {
            return;
        }

        var newUsers = [];
        for (var j = 0; j < users.length; j++) {
            if (users[j].id !== studentId) {
                newUsers.push(users[j]);
            }
        }
        this.saveUsers(newUsers);

        var dataKeys = ['profile', 'subjects', 'marks', 'attendance', 'assignments', 'activities'];
        for (var k = 0; k < dataKeys.length; k++) {
            localStorage.removeItem('acadtrack_' + studentId + '_' + dataKeys[k]);
        }

        showToast('Student "' + student.name + '" has been deleted', 'success');
        this.loadStats();
        this.loadStudents();
    },

    bindEvents: function () {
        var self = this;

        document.getElementById('logoutBtn').addEventListener('click', function () {
            if (confirm('Are you sure you want to logout?')) {
                localStorage.removeItem('acadtrack_session');
                window.location.href = 'index.html';
            }
        });

        document.getElementById('studentSearch').addEventListener('input', function () {
            self.loadStudents();
        });

        document.getElementById('viewModal').addEventListener('click', function (e) {
            if (e.target === e.currentTarget) {
                e.currentTarget.classList.remove('active');
            }
        });
    }
};

document.addEventListener('DOMContentLoaded', function () {
    AdminPanel.init();
});