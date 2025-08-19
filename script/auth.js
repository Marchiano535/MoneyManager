// Authentication System
class AuthSystem {
    constructor() {
        this.currentUser = null;
        this.init();
    }

    init() {
        // Check if user is already logged in
        const savedUser = localStorage.getItem('currentUser');
        if (savedUser) {
            this.currentUser = JSON.parse(savedUser);
            // Redirect to dashboard if already logged in
            if (window.location.pathname.includes('login.html') || window.location.pathname === '/') {
                window.location.href = 'index.html';
            }
        } else {
            // Redirect to login if not logged in and trying to access dashboard
            if (!window.location.pathname.includes('login.html') && window.location.pathname !== '/') {
                window.location.href = 'login.html';
            }
        }

        // Create demo account if doesn't exist
        this.createDemoAccount();
    }

    createDemoAccount() {
        const users = this.getUsers();
        const demoExists = users.find(user => user.username === 'demo');
        
        if (!demoExists) {
            const demoUser = {
                id: 'demo',
                username: 'demo',
                email: 'demo@moneytracker.com',
                password: 'demo123',
                createdAt: new Date().toISOString()
            };
            users.push(demoUser);
            localStorage.setItem('users', JSON.stringify(users));
        }
    }

    getUsers() {
        const users = localStorage.getItem('users');
        return users ? JSON.parse(users) : [];
    }

    saveUsers(users) {
        localStorage.setItem('users', JSON.stringify(users));
    }

    register(username, email, password, confirmPassword) {
        // Validation
        if (password !== confirmPassword) {
            throw new Error('Password dan konfirmasi password tidak sama');
        }

        if (password.length < 6) {
            throw new Error('Password minimal 6 karakter');
        }

        if (username.length < 3) {
            throw new Error('Username minimal 3 karakter');
        }

        const users = this.getUsers();
        
        // Check if username or email already exists
        const existingUser = users.find(user => 
            user.username === username || user.email === email
        );

        if (existingUser) {
            throw new Error('Username atau email sudah terdaftar');
        }

        // Create new user
        const newUser = {
            id: Date.now().toString(),
            username: username,
            email: email,
            password: password, // In real app, this should be hashed
            createdAt: new Date().toISOString()
        };

        users.push(newUser);
        this.saveUsers(users);

        return newUser;
    }

    login(username, password) {
        const users = this.getUsers();
        const user = users.find(user => 
            (user.username === username || user.email === username) && 
            user.password === password
        );

        if (!user) {
            throw new Error('Username/email atau password salah');
        }

        // Save current user session
        this.currentUser = user;
        localStorage.setItem('currentUser', JSON.stringify(user));

        return user;
    }

    logout() {
        this.currentUser = null;
        localStorage.removeItem('currentUser');
        window.location.href = 'login.html';
    }

    getCurrentUser() {
        return this.currentUser;
    }

    isLoggedIn() {
        return this.currentUser !== null;
    }
}

// Initialize auth system
const auth = new AuthSystem();

// UI Functions
function showMessage(message, type = 'error') {
    // Remove existing messages
    const existingMessages = document.querySelectorAll('.error-message, .success-message');
    existingMessages.forEach(msg => msg.remove());

    const messageDiv = document.createElement('div');
    messageDiv.className = type === 'error' ? 'error-message' : 'success-message';
    messageDiv.textContent = message;

    // Insert before the first form
    const firstForm = document.querySelector('.form-container');
    firstForm.insertBefore(messageDiv, firstForm.firstChild);

    // Auto remove after 5 seconds
    setTimeout(() => {
        messageDiv.remove();
    }, 5000);
}

function setLoading(button, loading) {
    if (loading) {
        button.disabled = true;
        button.classList.add('loading');
    } else {
        button.disabled = false;
        button.classList.remove('loading');
    }
}

function handleLogin(event) {
    event.preventDefault();
    
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;
    const submitBtn = event.target.querySelector('button[type="submit"]');

    setLoading(submitBtn, true);

    try {
        // Simulate network delay
        setTimeout(() => {
            try {
                auth.login(username, password);
                showMessage('Login berhasil! Mengalihkan...', 'success');
                
                // Redirect after short delay
                setTimeout(() => {
                    window.location.href = 'index.html';
                }, 1000);
                
            } catch (error) {
                showMessage(error.message);
                setLoading(submitBtn, false);
            }
        }, 800);
        
    } catch (error) {
        showMessage(error.message);
        setLoading(submitBtn, false);
    }

    return false;
}

function handleRegister(event) {
    event.preventDefault();
    
    const username = document.getElementById('regUsername').value;
    const email = document.getElementById('regEmail').value;
    const password = document.getElementById('regPassword').value;
    const confirmPassword = document.getElementById('regConfirmPassword').value;
    const submitBtn = event.target.querySelector('button[type="submit"]');

    setLoading(submitBtn, true);

    try {
        // Simulate network delay
        setTimeout(() => {
            try {
                auth.register(username, email, password, confirmPassword);
                showMessage('Registrasi berhasil! Silakan login.', 'success');
                
                // Clear form and switch to login
                event.target.reset();
                setTimeout(() => {
                    showLogin();
                    setLoading(submitBtn, false);
                }, 1500);
                
            } catch (error) {
                showMessage(error.message);
                setLoading(submitBtn, false);
            }
        }, 800);
        
    } catch (error) {
        showMessage(error.message);
        setLoading(submitBtn, false);
    }

    return false;
}

function showLogin() {
    document.getElementById('loginForm').classList.remove('hidden');
    document.getElementById('registerForm').classList.add('hidden');
}

function showRegister() {
    document.getElementById('loginForm').classList.add('hidden');
    document.getElementById('registerForm').classList.remove('hidden');
}

// Dashboard functions (for index.html)
function logout() {
    if (confirm('Apakah Anda yakin ingin keluar?')) {
        auth.logout();
    }
}

function initDashboard() {
    const user = auth.getCurrentUser();
    if (user) {
        document.getElementById('welcomeUser').textContent = `Selamat datang, ${user.username}!`;
    }
}

// Auto-initialize dashboard if on index page
if (window.location.pathname.includes('index.html') || 
    (!window.location.pathname.includes('login.html') && window.location.pathname !== '/')) {
    document.addEventListener('DOMContentLoaded', initDashboard);
}