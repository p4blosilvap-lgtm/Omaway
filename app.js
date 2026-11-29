// --- STORAGE WRAPPER (Prevents file:// protocol errors) ---
const Storage = {
    memoryUsers: '[]',
    memorySession: null,
    
    getUsers() {
        try {
            return localStorage.getItem('portal_users') || '[]';
        } catch (e) {
            return this.memoryUsers;
        }
    },
    setUsers(data) {
        try {
            localStorage.setItem('portal_users', data);
        } catch (e) {
            this.memoryUsers = data;
        }
    },
    getSession() {
        try {
            return sessionStorage.getItem('portal_session');
        } catch (e) {
            return this.memorySession;
        }
    },
    setSession(data) {
        try {
            sessionStorage.setItem('portal_session', data);
        } catch (e) {
            this.memorySession = data;
        }
    },
    removeSession() {
        try {
            sessionStorage.removeItem('portal_session');
        } catch (e) {
            this.memorySession = null;
        }
    }
};

// State and Router
const AppState = {
    currentUser: null,
    currentView: 'login'
};

// --- SIMULATED BACKEND ---
const API = {
    getUsers() {
        return JSON.parse(Storage.getUsers());
    },
    saveUsers(users) {
        Storage.setUsers(JSON.stringify(users));
    },
    register(name, email, password) {
        const users = this.getUsers();
        if (users.find(u => u.email === email)) {
            return { error: 'E-mail já cadastrado.' };
        }
        const newUser = {
            id: Date.now().toString(),
            name,
            email,
            password,
            verified: false,
            academic: {
                attendance: [
                    { date: '2023-10-01', status: 'present' },
                    { date: '2023-10-02', status: 'absent' },
                    { date: '2023-10-03', status: 'present' },
                    { date: '2023-10-04', status: 'present' },
                ],
                behavior: [
                    { date: '2023-09-15', type: 'positive', note: 'Excelente participação na feira de ciências.' },
                    { date: '2023-09-20', type: 'warning', note: 'Conversa excessiva durante a aula de matemática.' }
                ],
                finance: [
                    { month: 'Agosto/2023', value: 850.00, status: 'paid', dueDate: '2023-08-10' },
                    { month: 'Setembro/2023', value: 850.00, status: 'paid', dueDate: '2023-09-10' },
                    { month: 'Outubro/2023', value: 850.00, status: 'pending', dueDate: '2023-10-10' },
                ]
            }
        };
        users.push(newUser);
        this.saveUsers(users);
        return { success: true, user: newUser };
    },
    login(email, password) {
        const users = this.getUsers();
        const user = users.find(u => u.email === email && u.password === password);
        if (!user) return { error: 'E-mail ou senha inválidos.' };
        if (!user.verified) return { error: 'Por favor, verifique seu e-mail antes de fazer login.', unverified: true };
        
        const { password: _, ...safeUser } = user;
        Storage.setSession(JSON.stringify(safeUser));
        return { success: true, user: safeUser };
    },
    verifyEmail(email) {
        const users = this.getUsers();
        const userIndex = users.findIndex(u => u.email === email);
        if (userIndex !== -1) {
            users[userIndex].verified = true;
            this.saveUsers(users);
            return true;
        }
        return false;
    },
    getCurrentSession() {
        const session = Storage.getSession();
        return session ? JSON.parse(session) : null;
    },
    logout() {
        Storage.removeSession();
    }
};

// --- UTILS ---
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    const colors = type === 'error' ? 'bg-red-500 text-white' : 'bg-emerald-500 text-white';
    const icon = type === 'error' ? 'ph-warning-circle' : 'ph-check-circle';
    
    toast.className = `flex items-center gap-3 px-6 py-4 rounded-xl shadow-lg slide-up ${colors} font-medium text-sm`;
    toast.innerHTML = `<i class="${icon} text-xl"></i> <span>${message}</span>`;
    
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideUp 0.5s reverse forwards';
        setTimeout(() => toast.remove(), 500);
    }, 3000);
}

// --- ROUTER ---
function navigateTo(view, params = {}) {
    const root = document.getElementById('app-root');
    root.innerHTML = '';
    window.scrollTo(0, 0);

    if (view === 'dashboard' && !API.getCurrentSession()) {
        view = 'login';
    }

    switch (view) {
        case 'login':
            root.appendChild(Views.Login());
            break;
        case 'register':
            root.appendChild(Views.Register());
            break;
        case 'verification-alert':
            root.appendChild(Views.VerificationAlert(params.email));
            break;
        case 'verify-route':
            if (API.verifyEmail(params.email)) {
                showToast('E-mail verificado com sucesso! Faça login.', 'success');
            } else {
                showToast('Link de verificação inválido.', 'error');
            }
            navigateTo('login');
            break;
        case 'dashboard':
            root.appendChild(Views.Dashboard());
            break;
    }
}

// --- VIEWS ---
const Views = {
    // --- LOGIN ---
    Login: () => {
        const container = document.createElement('div');
        container.className = 'min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-brand-50 to-slate-100 fade-in';
        container.innerHTML = `
            <div class="w-full max-w-md glass rounded-3xl p-8 sm:p-10 shadow-2xl relative overflow-hidden">
                <div class="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-brand-400 to-brand-600"></div>
                <div class="text-center mb-8">
                    <div class="w-16 h-16 bg-brand-100 text-brand-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-inner">
                        <i class="ph ph-graduation-cap text-3xl"></i>
                    </div>
                    <h1 class="text-3xl font-bold text-slate-800 tracking-tight">Portal Escolar</h1>
                    <p class="text-slate-500 mt-2 text-sm">Acesse seu painel acadêmico</p>
                </div>

                <form id="login-form" class="space-y-5">
                    <div>
                        <label class="block text-sm font-medium text-slate-700 mb-1 ml-1">E-mail</label>
                        <div class="relative">
                            <i class="ph ph-envelope absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-lg"></i>
                            <input type="email" id="login-email" required placeholder="aluno@escola.com" class="w-full px-4 py-3 pl-11 rounded-xl border border-slate-200 bg-white/50 focus:bg-white focus:border-brand-500 focus:ring-4 focus:ring-brand-500/20 transition-all duration-300 outline-none">
                        </div>
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-slate-700 mb-1 ml-1">Senha</label>
                        <div class="relative">
                            <i class="ph ph-lock-key absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-lg"></i>
                            <input type="password" id="login-password" required placeholder="••••••••" class="w-full px-4 py-3 pl-11 rounded-xl border border-slate-200 bg-white/50 focus:bg-white focus:border-brand-500 focus:ring-4 focus:ring-brand-500/20 transition-all duration-300 outline-none">
                        </div>
                    </div>
                    
                    <button type="submit" class="w-full py-3 px-6 bg-brand-600 hover:bg-brand-700 text-white font-medium rounded-xl shadow-lg shadow-brand-500/30 hover:shadow-brand-500/50 transition-all duration-300 transform active:scale-[0.98] mt-6">
                        Entrar
                    </button>
                </form>

                <p class="text-center mt-8 text-sm text-slate-600">
                    Ainda não tem acesso? 
                    <button onclick="navigateTo('register')" class="text-brand-600 font-semibold hover:text-brand-700 hover:underline transition-colors">Cadastre-se</button>
                </p>
            </div>
        `;

        container.querySelector('#login-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const email = document.getElementById('login-email').value;
            const password = document.getElementById('login-password').value;
            
            const res = API.login(email, password);
            if (res.success) {
                navigateTo('dashboard');
            } else {
                showToast(res.error, 'error');
            }
        });

        return container;
    },

    // --- REGISTER ---
    Register: () => {
        const container = document.createElement('div');
        container.className = 'min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-brand-50 to-slate-100 fade-in py-12';
        container.innerHTML = `
            <div class="w-full max-w-md glass rounded-3xl p-8 sm:p-10 shadow-2xl relative overflow-hidden">
                <div class="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-emerald-400 to-brand-600"></div>
                
                <button onclick="navigateTo('login')" class="absolute top-6 left-6 text-slate-400 hover:text-slate-700 transition-colors">
                    <i class="ph ph-arrow-left text-2xl"></i>
                </button>

                <div class="text-center mb-8 mt-2">
                    <h1 class="text-3xl font-bold text-slate-800 tracking-tight">Criar Conta</h1>
                    <p class="text-slate-500 mt-2 text-sm">Preencha seus dados para acessar o portal</p>
                </div>

                <form id="register-form" class="space-y-4">
                    <div>
                        <label class="block text-sm font-medium text-slate-700 mb-1 ml-1">Nome Completo</label>
                        <div class="relative">
                            <i class="ph ph-user absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-lg"></i>
                            <input type="text" id="reg-name" required placeholder="João da Silva" class="w-full px-4 py-3 pl-11 rounded-xl border border-slate-200 bg-white/50 focus:bg-white focus:border-brand-500 focus:ring-4 focus:ring-brand-500/20 transition-all duration-300 outline-none">
                        </div>
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-slate-700 mb-1 ml-1">E-mail</label>
                        <div class="relative">
                            <i class="ph ph-envelope absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-lg"></i>
                            <input type="email" id="reg-email" required placeholder="aluno@escola.com" class="w-full px-4 py-3 pl-11 rounded-xl border border-slate-200 bg-white/50 focus:bg-white focus:border-brand-500 focus:ring-4 focus:ring-brand-500/20 transition-all duration-300 outline-none">
                        </div>
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-slate-700 mb-1 ml-1">Senha</label>
                        <div class="relative">
                            <i class="ph ph-lock-key absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-lg"></i>
                            <input type="password" id="reg-password" required placeholder="••••••••" class="w-full px-4 py-3 pl-11 rounded-xl border border-slate-200 bg-white/50 focus:bg-white focus:border-brand-500 focus:ring-4 focus:ring-brand-500/20 transition-all duration-300 outline-none">
                        </div>
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-slate-700 mb-1 ml-1">Confirmar Senha</label>
                        <div class="relative">
                            <i class="ph ph-lock-key absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-lg"></i>
                            <input type="password" id="reg-confirm" required placeholder="••••••••" class="w-full px-4 py-3 pl-11 rounded-xl border border-slate-200 bg-white/50 focus:bg-white focus:border-brand-500 focus:ring-4 focus:ring-brand-500/20 transition-all duration-300 outline-none">
                        </div>
                    </div>
                    
                    <button type="submit" class="w-full py-3 px-6 bg-slate-800 hover:bg-slate-900 text-white font-medium rounded-xl shadow-lg shadow-slate-900/30 hover:shadow-slate-900/50 transition-all duration-300 transform active:scale-[0.98] mt-6">
                        Finalizar Cadastro
                    </button>
                </form>
            </div>
        `;

        container.querySelector('#register-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('reg-name').value;
            const email = document.getElementById('reg-email').value;
            const password = document.getElementById('reg-password').value;
            const confirm = document.getElementById('reg-confirm').value;

            if (password !== confirm) {
                showToast('As senhas não coincidem.', 'error');
                return;
            }

            const res = API.register(name, email, password);
            if (res.success) {
                navigateTo('verification-alert', { email });
            } else {
                showToast(res.error, 'error');
            }
        });

        return container;
    },

    // --- VERIFICATION ALERT ---
    VerificationAlert: (email) => {
        const container = document.createElement('div');
        container.className = 'min-h-screen flex items-center justify-center p-6 bg-slate-50 fade-in';
        container.innerHTML = `
            <div class="w-full max-w-md bg-white rounded-3xl p-8 sm:p-10 shadow-xl border border-slate-100 text-center relative overflow-hidden">
                <div class="w-24 h-24 bg-blue-50 text-brand-500 rounded-full flex items-center justify-center mx-auto mb-6">
                    <i class="ph ph-paper-plane-tilt text-5xl"></i>
                </div>
                <h2 class="text-2xl font-bold text-slate-800 mb-3">Verifique seu E-mail</h2>
                <p class="text-slate-500 mb-8 leading-relaxed">
                    Enviamos um link de confirmação para <br><strong class="text-slate-700">${email}</strong>.<br>
                    Para fins de demonstração, clique no botão abaixo para simular o clique no link do e-mail.
                </p>
                
                <button onclick="navigateTo('verify-route', {email: '${email}'})" class="w-full py-3 px-6 bg-brand-600 hover:bg-brand-700 text-white font-medium rounded-xl shadow-lg shadow-brand-500/30 transition-all duration-300">
                    Simular Clique no E-mail
                </button>
            </div>
        `;
        return container;
    },

    // --- DASHBOARD ---
    Dashboard: () => {
        const user = API.getCurrentSession();
        const container = document.createElement('div');
        container.className = 'min-h-screen bg-slate-50 flex flex-col fade-in';
        
        container.innerHTML = `
            <!-- Topbar -->
            <header class="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
                <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 bg-brand-600 text-white rounded-xl flex items-center justify-center shadow-md">
                            <i class="ph ph-graduation-cap text-2xl"></i>
                        </div>
                        <h1 class="text-xl font-bold text-slate-800 hidden sm:block">Portal Escolar</h1>
                    </div>
                    
                    <div class="flex items-center gap-4">
                        <div class="flex flex-col items-end hidden sm:flex">
                            <span class="text-sm font-semibold text-slate-800">${user.name}</span>
                            <span class="text-xs text-brand-600 font-medium">Aluno Verificado</span>
                        </div>
                        <div class="w-10 h-10 rounded-full bg-slate-200 border-2 border-white shadow-sm flex items-center justify-center text-slate-600 font-bold">
                            ${user.name.charAt(0)}
                        </div>
                        <button id="logout-btn" class="ml-2 text-slate-400 hover:text-red-500 transition-colors p-2 rounded-lg hover:bg-red-50">
                            <i class="ph ph-sign-out text-xl"></i>
                        </button>
                    </div>
                </div>
            </header>

            <!-- Main Content -->
            <main class="flex-grow w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                
                <!-- Welcome Section -->
                <div class="mb-8">
                    <h2 class="text-3xl font-bold text-slate-800">Olá, ${user.name.split(' ')[0]}! 👋</h2>
                    <p class="text-slate-500 mt-2">Bem-vindo à sua Planilha Acadêmica e Financeira.</p>
                </div>

                <!-- Tabs Navigation -->
                <div class="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden mb-6 flex overflow-x-auto no-scrollbar">
                    <button class="tab-btn flex-1 py-4 px-6 font-medium text-sm border-b-2 border-brand-600 text-brand-600 bg-brand-50 flex items-center justify-center gap-2 transition-all whitespace-nowrap" data-target="finance">
                        <i class="ph ph-currency-dollar text-lg"></i> Mensalidade
                    </button>
                    <button class="tab-btn flex-1 py-4 px-6 font-medium text-sm border-b-2 border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-2 transition-all whitespace-nowrap" data-target="behavior">
                        <i class="ph ph-user-focus text-lg"></i> Comportamento
                    </button>
                    <button class="tab-btn flex-1 py-4 px-6 font-medium text-sm border-b-2 border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-2 transition-all whitespace-nowrap" data-target="attendance">
                        <i class="ph ph-calendar-check text-lg"></i> Presença
                    </button>
                </div>

                <!-- Tabs Content -->
                <div id="tab-content-container" class="relative min-h-[400px]">
                    <!-- Finance Tab -->
                    <div id="tab-finance" class="tab-pane fade-in block">
                        ${DashboardComponents.Finance(user.academic.finance)}
                    </div>
                    
                    <!-- Behavior Tab -->
                    <div id="tab-behavior" class="tab-pane fade-in hidden">
                        ${DashboardComponents.Behavior(user.academic.behavior)}
                    </div>
                    
                    <!-- Attendance Tab -->
                    <div id="tab-attendance" class="tab-pane fade-in hidden">
                        ${DashboardComponents.Attendance(user.academic.attendance)}
                    </div>
                </div>

            </main>
        `;

        // Event Listeners
        container.querySelector('#logout-btn').addEventListener('click', () => {
            API.logout();
            navigateTo('login');
        });

        const tabBtns = container.querySelectorAll('.tab-btn');
        const tabPanes = container.querySelectorAll('.tab-pane');

        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                // Reset buttons
                tabBtns.forEach(b => {
                    b.className = 'tab-btn flex-1 py-4 px-6 font-medium text-sm border-b-2 border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-2 transition-all whitespace-nowrap';
                });
                // Activate clicked button
                btn.className = 'tab-btn flex-1 py-4 px-6 font-medium text-sm border-b-2 border-brand-600 text-brand-600 bg-brand-50 flex items-center justify-center gap-2 transition-all whitespace-nowrap';
                
                // Hide all panes
                tabPanes.forEach(p => p.classList.add('hidden'));
                // Show target pane
                const target = btn.getAttribute('data-target');
                container.querySelector(\`#tab-\${target}\`).classList.remove('hidden');
            });
        });

        return container;
    }
};

// --- DASHBOARD COMPONENTS ---
const DashboardComponents = {
    Finance: (financeData) => {
        const getStatusBadge = (status) => {
            if (status === 'paid') return '<span class="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-semibold flex items-center gap-1 w-max"><i class="ph ph-check-circle"></i> Pago</span>';
            if (status === 'pending') return '<span class="px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-xs font-semibold flex items-center gap-1 w-max"><i class="ph ph-clock"></i> Pendente</span>';
            return '<span class="px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-semibold flex items-center gap-1 w-max"><i class="ph ph-warning-circle"></i> Vencido</span>';
        };

        const cards = financeData.map(item => `
            <div class="bg-white border border-slate-200 rounded-2xl p-6 hover-card flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div class="flex items-center gap-4">
                    <div class="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center text-slate-500 border border-slate-100">
                        <i class="ph ph-receipt text-2xl"></i>
                    </div>
                    <div>
                        <h4 class="font-bold text-slate-800">${item.month}</h4>
                        <p class="text-sm text-slate-500">Vencimento: ${new Date(item.dueDate).toLocaleDateString('pt-BR')}</p>
                    </div>
                </div>
                <div class="flex flex-row md:flex-col items-center md:items-end justify-between gap-2">
                    <span class="text-xl font-bold text-slate-800">R$ ${item.value.toFixed(2).replace('.', ',')}</span>
                    ${getStatusBadge(item.status)}
                </div>
            </div>
        `).join('');

        return `
            <div class="space-y-6">
                <div class="flex items-center justify-between mb-4">
                    <h3 class="text-lg font-bold text-slate-800">Histórico Financeiro</h3>
                    <button class="text-sm text-brand-600 font-medium hover:underline flex items-center gap-1"><i class="ph ph-download-simple"></i> Baixar Recibos</button>
                </div>
                <div class="grid grid-cols-1 gap-4">
                    ${cards}
                </div>
            </div>
        `;
    },

    Behavior: (behaviorData) => {
        const getIcon = (type) => {
            if (type === 'positive') return '<div class="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0"><i class="ph ph-star text-lg"></i></div>';
            return '<div class="w-10 h-10 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center shrink-0"><i class="ph ph-warning text-lg"></i></div>';
        };

        const items = behaviorData.map(item => `
            <div class="flex gap-4 p-4 rounded-2xl bg-white border border-slate-100 hover:border-slate-200 transition-colors">
                ${getIcon(item.type)}
                <div>
                    <div class="flex items-center gap-2 mb-1">
                        <span class="text-xs font-semibold text-slate-400">${new Date(item.date).toLocaleDateString('pt-BR')}</span>
                        <span class="w-1 h-1 rounded-full bg-slate-300"></span>
                        <span class="text-xs font-semibold ${item.type === 'positive' ? 'text-emerald-600' : 'text-amber-600'}">
                            ${item.type === 'positive' ? 'Observação Positiva' : 'Ponto de Atenção'}
                        </span>
                    </div>
                    <p class="text-slate-700 text-sm leading-relaxed">${item.note}</p>
                </div>
            </div>
        `).join('');

        return `
            <div class="bg-white border border-slate-200 rounded-3xl p-6 md:p-8">
                <h3 class="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
                    <i class="ph ph-notebook text-brand-500"></i> Registros Pedagógicos
                </h3>
                <div class="space-y-4 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-200 before:to-transparent hidden"></div>
                <div class="space-y-4">
                    ${items}
                </div>
            </div>
        `;
    },

    Attendance: (attendanceData) => {
        const items = attendanceData.map(item => `
            <tr class="border-b border-slate-100 last:border-0 hover:bg-slate-50 transition-colors">
                <td class="py-4 px-6 text-sm text-slate-600 font-medium">${new Date(item.date).toLocaleDateString('pt-BR')}</td>
                <td class="py-4 px-6 text-sm text-slate-600">Período Integral</td>
                <td class="py-4 px-6 text-right">
                    ${item.status === 'present' 
                        ? '<span class="inline-flex items-center gap-1.5 py-1 px-3 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-100"><span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Presente</span>' 
                        : '<span class="inline-flex items-center gap-1.5 py-1 px-3 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-100"><span class="w-1.5 h-1.5 rounded-full bg-red-500"></span> Falta</span>'
                    }
                </td>
            </tr>
        `).join('');

        const totalDays = attendanceData.length;
        const presentDays = attendanceData.filter(d => d.status === 'present').length;
        const percentage = Math.round((presentDays / totalDays) * 100);

        return `
            <div class="space-y-6">
                <!-- Summary Cards -->
                <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div class="bg-brand-600 text-white rounded-2xl p-6 relative overflow-hidden">
                        <div class="absolute -right-6 -top-6 text-white/10">
                            <i class="ph-fill ph-chart-pie-slice text-9xl"></i>
                        </div>
                        <p class="text-brand-100 text-sm font-medium mb-1">Frequência Geral</p>
                        <h4 class="text-4xl font-bold">${percentage}%</h4>
                    </div>
                    <div class="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-center">
                        <p class="text-slate-500 text-sm font-medium mb-1">Aulas Assistidas</p>
                        <h4 class="text-3xl font-bold text-slate-800">${presentDays} <span class="text-base font-normal text-slate-400">dias</span></h4>
                    </div>
                    <div class="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-center">
                        <p class="text-slate-500 text-sm font-medium mb-1">Total de Faltas</p>
                        <h4 class="text-3xl font-bold text-slate-800">${totalDays - presentDays} <span class="text-base font-normal text-slate-400">dias</span></h4>
                    </div>
                </div>

                <!-- Table -->
                <div class="bg-white border border-slate-200 rounded-3xl overflow-hidden">
                    <div class="overflow-x-auto">
                        <table class="w-full text-left border-collapse">
                            <thead>
                                <tr class="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500 font-semibold">
                                    <th class="py-4 px-6">Data</th>
                                    <th class="py-4 px-6">Período</th>
                                    <th class="py-4 px-6 text-right">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${items}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;
    }
};

// --- INITIALIZE APP ---
function initApp() {
    if (API.getCurrentSession()) {
        navigateTo('dashboard');
    } else {
        navigateTo('login');
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}
