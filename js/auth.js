/* ============================================
   AUTH SYSTEM - Login / Register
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
        setTimeout(function () {
            toast.remove();
        }, 300);
    }, 3000);
}

var AuthManager = {

    DEFAULT_ADMIN: {
        id: 'admin_001',
        username: 'admin',
        password: 'admin123',
        role: 'admin',
        name: 'System Administrator',
        email: 'admin@acadtrack.com'
    },

    init: function () {
        this.initializeAdmin();
        this.checkExistingSession();
        this.bindEvents();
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

    initializeAdmin: function () {
        var users = this.getUsers();
        var adminExists = false;
        for (var i = 0; i < users.length; i++) {
            if (users[i].username === 'admin') {
                adminExists = true;
                break;
            }
        }
        if (!adminExists) {
            var admin = {};
            for (var key in this.DEFAULT_ADMIN) {
                admin[key] = this.DEFAULT_ADMIN[key];
            }
            admin.createdAt = new Date().toISOString();
            users.push(admin);
            this.saveUsers(users);
        }
    },

    getSession: function () {
        try {
            return JSON.parse(localStorage.getItem('acadtrack_session'));
        } catch (e) {
            return null;
        }
    },

    setSession: function (user, remember) {
        var session = {
            id: user.id,
            username: user.username,
            name: user.name,
            role: user.role,
            loggedInAt: new Date().toISOString()
        };
        localStorage.setItem('acadtrack_session', JSON.stringify(session));
        if (remember) {
            localStorage.setItem('acadtrack_remember', user.username);
        }
    },

    checkExistingSession: function () {
        var session = this.getSession();
        if (session) {
            this.redirectByRole(session.role);
        }
    },

    redirectByRole: function (role) {
        if (role === 'admin') {
            window.location.href = 'admin.html';
        } else {
            window.location.href = 'dashboard.html';
        }
    },

    login: function (username, password) {
        var users = this.getUsers();
        var user = null;
        for (var i = 0; i < users.length; i++) {
            if ((users[i].username === username || users[i].email === username) && users[i].password === password) {
                user = users[i];
                break;
            }
        }
        if (!user) {
            return { success: false, message: 'Invalid username or password' };
        }
        user.lastLogin = new Date().toISOString();
        this.saveUsers(users);
        return { success: true, user: user };
    },

    register: function (data) {
        var users = this.getUsers();
        for (var i = 0; i < users.length; i++) {
            if (users[i].username === data.username) {
                return { success: false, message: 'Username already taken' };
            }
            if (users[i].email === data.email) {
                return { success: false, message: 'Email already registered' };
            }
        }
        var newUser = {
            id: 'stu_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
            name: data.name,
            username: data.username,
            email: data.email,
            rollNumber: data.rollNumber,
            password: data.password,
            role: 'student',
            createdAt: new Date().toISOString(),
            lastLogin: null
        };
        users.push(newUser);
        this.saveUsers(users);

        localStorage.setItem('acadtrack_' + newUser.id + '_profile', JSON.stringify({
            name: data.name,
            rollNumber: data.rollNumber,
            email: data.email
        }));

        return { success: true, user: newUser };
    },

    logout: function () {
        localStorage.removeItem('acadtrack_session');
        window.location.href = 'index.html';
    },

    switchTab: function (tab) {
        var tabs = document.querySelectorAll('.tab-btn');
        var forms = document.querySelectorAll('.auth-form');
        for (var i = 0; i < tabs.length; i++) {
            tabs[i].classList.remove('active');
        }
        for (var j = 0; j < forms.length; j++) {
            forms[j].classList.remove('active');
        }
        var targetTab = document.querySelector('.tab-btn[data-tab="' + tab + '"]');
        var targetForm = document.getElementById(tab + 'Form');
        if (targetTab) targetTab.classList.add('active');
        if (targetForm) targetForm.classList.add('active');
    },

    handleLogin: function () {
        var username = document.getElementById('loginUsername').value.trim();
        var password = document.getElementById('loginPassword').value;
        var remember = document.getElementById('rememberMe').checked;

        if (!username || !password) {
            showToast('Please fill in all fields', 'error');
            return;
        }

        var result = this.login(username, password);
        if (result.success) {
            this.setSession(result.user, remember);
            showToast('Welcome back, ' + result.user.name + '! 🎉', 'success');
            var self = this;
            setTimeout(function () {
                self.redirectByRole(result.user.role);
            }, 800);
        } else {
            showToast(result.message, 'error');
        }
    },

    handleRegister: function () {
        var password = document.getElementById('regPassword').value;
        var confirm = document.getElementById('regConfirm').value;

        if (password !== confirm) {
            showToast('Passwords do not match', 'error');
            return;
        }

        if (password.length < 6) {
            showToast('Password must be at least 6 characters', 'error');
            return;
        }

        var data = {
            name: document.getElementById('regName').value.trim(),
            username: document.getElementById('regUsername').value.trim().toLowerCase(),
            email: document.getElementById('regEmail').value.trim().toLowerCase(),
            rollNumber: document.getElementById('regRoll').value.trim(),
            password: password
        };

        if (!data.name || !data.username || !data.email || !data.rollNumber) {
            showToast('Please fill in all fields', 'error');
            return;
        }

        if (data.username.length < 3) {
            showToast('Username must be at least 3 characters', 'error');
            return;
        }

        var result = this.register(data);
        if (result.success) {
            showToast('Registration successful! Logging you in...', 'success');
            this.setSession(result.user, false);
            var self = this;
            setTimeout(function () {
                self.redirectByRole('student');
            }, 1000);
        } else {
            showToast(result.message, 'error');
        }
    },

    bindEvents: function () {
        var self = this;

        var tabBtns = document.querySelectorAll('.tab-btn');
        for (var i = 0; i < tabBtns.length; i++) {
            tabBtns[i].addEventListener('click', function () {
                self.switchTab(this.getAttribute('data-tab'));
            });
        }

        var switchLinks = document.querySelectorAll('[data-switch]');
        for (var j = 0; j < switchLinks.length; j++) {
            switchLinks[j].addEventListener('click', function (e) {
                e.preventDefault();
                self.switchTab(this.getAttribute('data-switch'));
            });
        }

        var toggleBtns = document.querySelectorAll('.toggle-password');
        for (var k = 0; k < toggleBtns.length; k++) {
            toggleBtns[k].addEventListener('click', function () {
                var target = document.getElementById(this.getAttribute('data-target'));
                if (target.type === 'password') {
                    target.type = 'text';
                    this.classList.remove('fa-eye');
                    this.classList.add('fa-eye-slash');
                } else {
                    target.type = 'password';
                    this.classList.remove('fa-eye-slash');
                    this.classList.add('fa-eye');
                }
            });
        }

        var loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.addEventListener('submit', function (e) {
                e.preventDefault();
                self.handleLogin();
            });
        }

        var registerForm = document.getElementById('registerForm');
        if (registerForm) {
            registerForm.addEventListener('submit', function (e) {
                e.preventDefault();
                self.handleRegister();
            });
        }

        var adminBtn = document.getElementById('adminLoginBtn');
        if (adminBtn) {
            adminBtn.addEventListener('click', function () {
                document.getElementById('loginUsername').value = 'admin';
                document.getElementById('loginPassword').value = 'admin123';
                showToast('Admin credentials filled. Click Login.', 'info');
            });
        }

        var remembered = localStorage.getItem('acadtrack_remember');
        if (remembered) {
            var loginInput = document.getElementById('loginUsername');
            var rememberCheck = document.getElementById('rememberMe');
            if (loginInput) loginInput.value = remembered;
            if (rememberCheck) rememberCheck.checked = true;
        }
    }
};

document.addEventListener('DOMContentLoaded', function () {
    AuthManager.init();
});