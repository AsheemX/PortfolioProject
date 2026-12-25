// نظام إدارة المشاريع مع MySQL - محدث للاتصال مع PHP
        class ProjectManager {
            constructor() {
                this.projects = [];
                this.users = [];
                this.currentUser = null;
                this.currentImageFile = null;
                this.selectedProjectImages = [];
                this.chart = null;
                this.csrfToken = null;
                this.init();
            }

            async init() {
                console.log('🚀 جاري تهيئة نظام إدارة المشاريع...');
                this.setupEventListeners();
                await this.checkLogin();
                this.setupMobileMenu();
            }

            // تحميل المشاريع من قاعدة البيانات
            async loadProjects() {
                try {
                    this.showMainStatus('جاري تحميل المشاريع...', 'info');
                    console.log('📥 جاري تحميل المشاريع...');

                    const response = await fetch('api.php?action=get_projects');
                    const result = await response.json();

                    if (result.success) {
                        this.projects = result.data || [];
                        this.displayProjects();
                        this.updateSystemStatus();
                        this.updateStats();
                        this.hideMainStatus();
                        this.showMainStatus(`تم تحميل ${this.projects.length} مشروع ✅`, 'success');
                    } else {
                        throw new Error(result.message || 'فشل في تحميل المشاريع');
                    }
                } catch (error) {
                    console.error('❌ خطأ في تحميل المشاريع:', error);
                    this.projects = [];
                    this.displayProjects();
                    this.showMainStatus('فشل في تحميل المشاريع ❌', 'error');
                }
            }

            // تحميل المستخدمين من قاعدة البيانات
            async loadUsers() {
                try {
                    const response = await fetch('api.php?action=get_users', { credentials: 'same-origin', cache: 'no-store' });
                    const result = await response.json();

                    if (result.success) {
                        this.users = result.data || [];
                        this.displayUsers();
                        this.updateSystemStatus();
                    } else {
                        throw new Error(result.message || 'فشل في تحميل المستخدمين');
                    }
                } catch (error) {
                    console.error('❌ خطأ في تحميل المستخدمين:', error);
                    this.users = [];
                    this.displayUsers();
                }
            }

            async postForm(url, formData) {
                if (this.csrfToken) formData.append('csrf_token', this.csrfToken);
                return fetch(url, { method: 'POST', body: formData, credentials: 'same-origin' });
            }

            // تسجيل الدخول
            async login(username, password, rememberMe = false) {
                try {
                    this.setLoginButtonState(true);

                    const formData = new FormData();
                    formData.append('action', 'login');
                    formData.append('username', username);
                    formData.append('password', password);
                    if (rememberMe) formData.append('remember_me', '1');

                    const response = await fetch('api.php', { method: 'POST', body: formData, credentials: 'same-origin' });

                    const result = await response.json();

                    if (result.success) {
                        this.currentUser = { username: result.username || username, role: result.role || null };
                        this.csrfToken = result.csrf_token;
                        this.showAdminPanel();
                        await this.loadProjects();
                        await this.loadUsers();
                        // تحديث اسم المستخدم في نموذج تغيير كلمة المرور
                        this.updateSystemStatus();
                        // this.updateUserInterface();
                        return true;
                    } else {
                        return false;
                    }
                } catch (error) {
                    console.error('❌ خطأ في تسجيل الدخول:', error);
                    return false;
                } finally {
                    this.setLoginButtonState(false);
                }
            }

            // إضافة مستخدم جديد
            async addUser(username, password, role = 'editor', avatarFile = null) {
                try {
                    const formData = new FormData();
                    formData.append('action', 'add_user');
                    formData.append('username', username);
                    formData.append('password', password);

                    const response = await this.postForm('api.php', formData);

                    const result = await response.json();

                    if (result.success) {
                        await this.loadUsers();
                        return { success: true, message: 'تم إضافة المستخدم بنجاح' };
                    } else {
                        throw new Error(result.message || 'فشل في إضافة المستخدم');
                    }
                } catch (error) {
                    console.error('❌ خطأ في إضافة المستخدم:', error);
                    throw error;
                }
            }

            // تغيير كلمة المرور
            async changePassword(currentPassword, newPassword) {
                try {
                    const formData = new FormData();
                    formData.append('action', 'change_password');
                    formData.append('username', this.currentUser.username);
                    formData.append('current_password', currentPassword);
                    formData.append('new_password', newPassword);

                    const response = await this.postForm('api.php', formData);

                    const result = await response.json();

                    if (result.success) {
                        return { success: true, message: 'تم تغيير كلمة المرور بنجاح' };
                    } else {
                        throw new Error(result.message || 'فشل في تغيير كلمة المرور');
                    }
                } catch (error) {
                    console.error('❌ خطأ في تغيير كلمة المرور:', error);
                    throw error;
                }
            }

            // استعادة كلمة المرور
            async resetPassword(username) {
                try {
                    const formData = new FormData();
                    formData.append('action', 'reset_password');
                    formData.append('username', username);

                    const response = await this.postForm('api.php', formData);

                    const result = await response.json();

                    if (result.success) {
                        return { success: true, message: 'تم إعادة تعيين كلمة المرور إلى 123456' };
                    } else {
                        throw new Error(result.message || 'فشل في إعادة تعيين كلمة المرور');
                    }
                } catch (error) {
                    console.error('❌ خطأ في إعادة تعيين كلمة المرور:', error);
                    throw error;
                }
            }

            // تحديث واجهة المستخدم بناءً على المستخدم المسجل
            updateUserInterface() {
                if (this.currentUser && this.currentUser.username) {
                    // تحديث اسم المستخدم في نموذج تغيير كلمة المرور
                    document.getElementById('currentUsername').value = this.currentUser.username;

                    // يمكنك إضافة تحديثات أخرى هنا إذا لزم الأمر
                    // مثل عرض اسم المستخدم في الهيدر، إلخ
                }
            }

            // حذف مستخدم
            async deleteUser(userId) {
                try {
                    const formData = new FormData();
                    formData.append('action', 'delete_user');
                    formData.append('id', userId);

                    const response = await this.postForm('api.php', formData);

                    const result = await response.json();

                    if (result.success) {
                        await this.loadUsers();
                        return { success: true, message: 'تم حذف المستخدم بنجاح' };
                    } else {
                        throw new Error(result.message || 'فشل في حذف المستخدم');
                    }
                } catch (error) {
                    console.error('❌ خطأ في حذف المستخدم:', error);
                    throw error;
                }
            }

            // إضافة مشروع جديد
            async addProject(projectData) {
                try {
                    this.setSaveButtonState(true);


                    // إضافة للتصحيح
                    console.log('📝 بيانات المشروع المراد إضافته:', projectData);
                    // رفع الصورة أولاً
                    let imageUrl = '';
                    if (this.currentImageFile) {
                        console.log('🖼️ جاري رفع الصورة الرئيسية...');
                        const uploadResult = await this.uploadImage(this.currentImageFile);
                        if (uploadResult.success) {
                            imageUrl = uploadResult.imageUrl;
                            console.log('✅ تم رفع الصورة:', imageUrl);
                        } else {
                            throw new Error(uploadResult.message || 'فشل في رفع الصورة');
                        }
                    } else {
                        throw new Error('يجب اختيار صورة واحدة على الأقل للمشروع');
                    }

                    // -----------------------
                    // 🔍 DEBUG: تسجيل البيانات قبل الإرسال
                    console.log('📤 بيانات المشروع المرسلة:', {
                        title: projectData.title,
                        category: projectData.category,
                        description: projectData.description,
                        location: projectData.location,
                        duration: projectData.duration,
                        image_url: imageUrl
                    });
                    // -----------------------


                    // إضافة المشروع
                    const formData = new FormData();
                    formData.append('action', 'add_project');
                    formData.append('title', projectData.title);
                    formData.append('category', projectData.category);
                    formData.append('description', projectData.description);
                    formData.append('image_url', imageUrl);
                    formData.append('location', projectData.location);
                    formData.append('duration', projectData.duration);
                    (this.selectedProjectImages || []).slice(1).forEach(file => formData.append('gallery_images[]', file));
                    // ------------------------
                    // 🔍 DEBUG: تسجيل بيانات FormData
                    console.log('📋 FormData contents:');
                    for (let pair of formData.entries()) {
                        console.log(pair[0] + ': ' + pair[1]);
                    }
                    // --------------------------
                    const response = await this.postForm('api.php', formData);

                    const result = await response.json();
                    // -----------------------
                    // 🔍 DEBUG: تسجيل النتيجة
                    console.log('📥 استجابة الخادم:', result);

                    // -----------------------
                    if (result.success) {
                        await this.loadProjects(); // إعادة تحميل المشاريع
                        return { success: true };
                    } else {
                        throw new Error(result.message || 'فشل في إضافة المشروع');
                    }
                } catch (error) {
                    console.error('❌ خطأ في إضافة المشروع:', error);
                    throw error;
                } finally {
                    this.setSaveButtonState(false);
                }
            }

            // رفع الصورة
            async uploadImage(file) {
                try {
                    const formData = new FormData();
                    formData.append('image', file);

                    const response = await this.postForm('upload.php', formData);

                    return await response.json();
                } catch (error) {
                    console.error('❌ خطأ في رفع الصورة:', error);
                    return { success: false, message: 'فشل في رفع الصورة' };
                }
            }

            // حذف مشروع
            async deleteProject(projectId) {
                try {
                    const formData = new FormData();
                    formData.append('action', 'delete_project');
                    formData.append('id', projectId);

                    const response = await this.postForm('api.php', formData);

                    const result = await response.json();

                    if (result.success) {
                        await this.loadProjects(); // إعادة تحميل المشاريع
                        return { success: true };
                    } else {
                        throw new Error(result.message || 'فشل في حذف المشروع');
                    }
                } catch (error) {
                    console.error('❌ خطأ في حذف المشروع:', error);
                    throw error;
                }
            }

            // تحديث الإحصائيات
            updateStats() {
                const total = this.projects.length;
                const tank = this.projects.filter(p => p.category === 'tank-insulation').length;
                const roof = this.projects.filter(p => p.category === 'roof-insulation').length;
                const epoxy = this.projects.filter(p => p.category === 'epoxy').length;
                const marble = this.projects.filter(p => p.category === 'marble').length;

                document.getElementById('totalProjects').textContent = total;
                document.getElementById('tankProjects').textContent = tank;
                document.getElementById('roofProjects').textContent = roof;
                document.getElementById('epoxyProjects').textContent = epoxy;
                document.getElementById('marbleProjects').textContent = marble;

                this.updateChart();
            }

            // تحديث الرسم البياني
            updateChart() {
                const ctx = document.getElementById('chartCanvas').getContext('2d');

                if (this.chart) {
                    this.chart.destroy();
                }

                const tank = this.projects.filter(p => p.category === 'tank-insulation').length;
                const roof = this.projects.filter(p => p.category === 'roof-insulation').length;
                const epoxy = this.projects.filter(p => p.category === 'epoxy').length;
                const marble = this.projects.filter(p => p.category === 'marble').length;

                this.chart = new Chart(ctx, {
                    type: 'doughnut',
                    data: {
                        labels: ['عزل الخزانات', 'عزل الأسطح', 'إيبوكسي المواقف', 'اعمال الرخام'],
                        datasets: [{
                            data: [tank, roof, epoxy, marble],
                            backgroundColor: [
                                '#e74c3c',
                                '#3498db',
                                '#2ecc71',
                                '#f39c12'
                            ],
                            borderWidth: 2,
                            borderColor: '#fff'
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                            legend: {
                                position: 'bottom',
                                rtl: true
                            }
                        }
                    }
                });
            }

            // عرض المستخدمين
            displayUsers() {
                const container = document.getElementById('usersList');

                if (this.users.length === 0) {
                    container.innerHTML = `
                        <div class="text-center py-3 text-muted">
                            <i class="fas fa-users fa-2x mb-2"></i>
                            <p>لا يوجد مستخدمون مسجلون</p>
                        </div>
                    `;
                    return;
                }

                container.innerHTML = this.users.map(user => `
                    <div class="user-item">
                        <div class="d-flex justify-content-between align-items-center">
                            <div class="d-flex align-items-center gap-2">
                                ${user.avatar_url ? `<img src="${user.avatar_url}" class="user-avatar" alt="">` : `<span class="user-avatar user-avatar-placeholder"><i class="fas fa-user"></i></span>`}
                                <div><strong>${user.username}</strong><br><small class="text-muted">${user.role === 'admin' ? 'مدير' : (user.role === 'editor' ? 'محرر' : 'نوع غير محدد')} · آخر دخول: ${user.last_login_at ? this.formatDate(user.last_login_at) : 'لم يسجل'}</small><br><small class="text-muted">تم الإنشاء: ${this.formatDate(user.created_at)}</small></div>
                            </div>
                            <div class="btn-group">
                                <button class="btn btn-sm btn-outline-danger" onclick="projectManager.deleteUserHandler(${user.id}, '${user.username}')"
                                        ${user.username === 'admin' ? 'disabled' : ''}>
                                    <i class="fas fa-trash"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                `).join('');
            }

            // معالج حذف المستخدم
            async deleteUserHandler(userId, username) {
                if (confirm(`هل أنت متأكد من حذف المستخدم "${username}"؟`)) {
                    try {
                        await this.deleteUser(userId);
                        this.showMainStatus('تم حذف المستخدم بنجاح ✅', 'success');
                    } catch (error) {
                        this.showMainStatus('فشل في حذف المستخدم ❌', 'error');
                    }
                }
            }

            // معالج إعادة تعيين كلمة المرور
            async resetUserPassword(userId, username) {
                if (confirm(`هل تريد إعادة تعيين كلمة مرور المستخدم "${username}" إلى 123456؟`)) {
                    try {
                        await this.resetPassword(username);
                        this.showMainStatus('تم إعادة تعيين كلمة المرور بنجاح ✅', 'success');
                    } catch (error) {
                        this.showMainStatus('فشل في إعادة تعيين كلمة المرور ❌', 'error');
                    }
                }
            }

            // عرض نسيان كلمة المرور
            showForgotPassword() {
                const username = prompt('أدخل اسم المستخدم الذي تريد استعادة كلمة المرور له:');
                if (username) {
                    this.resetUserPassword(null, username);
                }
            }

            // تصدير البيانات
            async exportData() {
                try {
                    const data = {
                        projects: this.projects,
                        users: this.users,
                        exportDate: new Date().toISOString()
                    };

                    const dataStr = JSON.stringify(data, null, 2);
                    const dataBlob = new Blob([dataStr], { type: 'application/json' });

                    const link = document.createElement('a');
                    link.href = URL.createObjectURL(dataBlob);
                    link.download = `portfolio-backup-${new Date().toISOString().split('T')[0]}.json`;
                    link.click();

                    URL.revokeObjectURL(link.href);
                    this.showMainStatus('تم تصدير البيانات بنجاح ✅', 'success');
                } catch (error) {
                    console.error('❌ خطأ في تصدير البيانات:', error);
                    this.showMainStatus('فشل في تصدير البيانات ❌', 'error');
                }
            }

            // مسح جميع البيانات
            async clearAllData() {
                if (confirm('⚠️ هل أنت متأكد من مسح جميع البيانات؟ لا يمكن التراجع عن هذا الإجراء!')) {
                    try {
                        // حذف جميع المشاريع واحداً تلو الآخر
                        for (const project of this.projects) {
                            await this.deleteProject(project.id);
                        }
                        this.showMainStatus('تم مسح جميع البيانات ✅', 'success');
                    } catch (error) {
                        console.error('❌ خطأ في مسح البيانات:', error);
                        this.showMainStatus('فشل في مسح البيانات ❌', 'error');
                    }
                }
            }

            // التحقق من جلسة الخادم عند كل فتح للوحة الإدارة
            async checkLogin() {
                try {
                    const response = await fetch('api.php?action=auth_status', { credentials: 'same-origin', cache: 'no-store' });
                    const result = await response.json();
                    if (result.authenticated) {
                        this.currentUser = { username: result.username, role: result.role || null, id: result.id || null, avatar_url: result.avatar_url || null };
                        this.csrfToken = result.csrf_token;
                        this.showAdminPanel();
                        await this.loadProjects();
                        await this.loadUsers();
                        this.updateUserInterface();
                    } else {
                        this.currentUser = null;
                        this.csrfToken = null;
                        this.showLoginScreen();
                    }
                } catch (error) {
                    console.error('تعذر التحقق من جلسة الإدارة:', error);
                    this.showLoginScreen();
                }
            }

            async logout() {
                try {
                    const formData = new FormData();
                    formData.append('action', 'logout');
                    const response = await this.postForm('api.php', formData);
                    const result = await response.json();
                    if (!result.success) throw new Error(result.message || 'تعذر تسجيل الخروج');
                } catch (error) {
                    console.error('Logout error:', error);
                    this.showMainStatus('تعذر إنهاء الجلسة. حاول مرة أخرى.', 'error');
                    return;
                }
                this.currentUser = null;
                this.csrfToken = null;
                this.projects = [];
                this.users = [];
                this.showLoginScreen();
            }

            showLoginScreen() {
                document.getElementById('loginScreen').style.display = 'flex';
                document.getElementById('adminPanel').style.display = 'none';
            }

            showAdminPanel() {
                document.getElementById('loginScreen').style.display = 'none';
                document.getElementById('adminPanel').style.display = 'block';
                this.showTab('projects');
            }

            showTab(tabName) {
                document.querySelectorAll('.tab-content').forEach(tab => {
                    tab.style.display = 'none';
                });

                document.querySelectorAll('.nav-link').forEach(link => {
                    link.classList.remove('active');
                });

                const targetTab = document.getElementById(tabName + '-tab');
                if (targetTab) {
                    targetTab.style.display = 'block';
                }

                const activeLink = document.querySelector(`[data-tab="${tabName}"]`);
                if (activeLink) {
                    activeLink.classList.add('active');
                }

                const titles = {
                    'projects': 'إدارة المشاريع',
                    'add-project': 'إضافة مشروع جديد',
                    'stats': 'الإحصائيات',
                    'settings': 'الإعدادات'
                };
                document.getElementById('pageTitle').textContent = titles[tabName] || 'لوحة التحكم';

                if (tabName === 'projects') {
                    this.displayProjects();
                }

                if (tabName === 'stats') {
                    this.updateStats();
                }

                if (tabName === 'settings') {
                    this.updateSystemStatus();
                    this.updateUserInterface(); // أضف هذا السطر
                }
            }

            displayProjects(filterCategory = 'all') {
                const container = document.getElementById('projectsList');
                let filteredProjects = this.projects;

                if (filterCategory !== 'all') {
                    filteredProjects = this.projects.filter(project => project.category === filterCategory);
                }

                if (filteredProjects.length === 0) {
                    container.innerHTML = `
                        <div class="col-12 text-center py-5">
                            <i class="fas fa-inbox fa-3x text-muted mb-3"></i>
                            <h5 class="text-muted">لا توجد مشاريع</h5>
                            <p class="text-muted">قم بإضافة مشروع جديد لبدء العرض</p>
                        </div>
                    `;
                    return;
                }

                container.innerHTML = filteredProjects.map(project => `
                    <div class="col-12 col-sm-6 col-lg-4">
                        <div class="card project-card">
                            <img src="${project.image_url}" class="card-img-top project-image" alt="${project.title}" 
                                onerror="this.src='images/1.jpg'">
                            <div class="card-body">
                                <h6 class="card-title">${project.title}</h6>
                                <p class="card-text small text-muted">${project.description?.substring(0, 80) || 'لا يوجد وصف'}...</p>
                                <div class="d-flex justify-content-between align-items-center">
                                    <span class="badge bg-primary">${this.getCategoryName(project.category)}</span>
                                    <small class="text-muted">${this.formatDate(project.created_at)}</small>
                                </div>
                            </div>
                            <div class="card-footer">
                                <button class="btn btn-sm btn-outline-danger w-100" onclick="projectManager.deleteProjectHandler(${project.id})">
                                    <i class="fas fa-trash"></i> حذف
                                </button>
                            </div>
                        </div>
                    </div>
                `).join('');
            }

            async deleteProjectHandler(projectId) {
                if (confirm('هل أنت متأكد من حذف هذا المشروع؟')) {
                    try {
                        await this.deleteProject(projectId);
                        this.showMainStatus('تم حذف المشروع بنجاح ✅', 'success');
                    } catch (error) {
                        this.showMainStatus('فشل في حذف المشروع ❌', 'error');
                    }
                }
            }

            getCategoryName(category) {
                const categories = {
                    'tank-insulation': 'عزل الخزانات',
                    'roof-insulation': 'عزل الأسطح',
                    'epoxy': 'إيبوكسي المواقف',
                    'marble': 'اعمال الرخام'
                };
                return categories[category] || category;
            }

            formatDate(dateString) {
                if (!dateString) return '';
                const date = new Date(dateString);
                return date.toLocaleDateString('ar-EG');
            }

            showUploadStatus(message, type) {
                const statusElement = document.getElementById('uploadStatus');
                statusElement.innerHTML = `
                    <div class="upload-status ${type}">
                        <i class="fas fa-${type === 'success' ? 'check' : type === 'error' ? 'exclamation-triangle' : 'info'}-circle me-2"></i>
                        ${message}
                    </div>
                `;

                setTimeout(() => {
                    if (statusElement.innerHTML.includes(message)) {
                        statusElement.innerHTML = '';
                    }
                }, 5000);
            }

            showLoginToast(message, type = 'info') {
                const container = document.getElementById('loginToastContainer');
                if (!container) return;
                const toast = document.createElement('div');
                const icons = { success: 'check-circle', error: 'exclamation-circle', info: 'info-circle' };
                toast.className = `login-toast ${type}`;
                const icon = document.createElement('i');
                icon.className = `fas fa-${icons[type] || icons.info}`;
                icon.setAttribute('aria-hidden', 'true');
                const text = document.createElement('span');
                text.textContent = message;
                toast.append(icon, text);
                container.appendChild(toast);
                requestAnimationFrame(() => toast.classList.add('show'));
                window.setTimeout(() => {
                    toast.classList.remove('show');
                    window.setTimeout(() => toast.remove(), 250);
                }, 3500);
            }

            showMainStatus(message, type) {
                let statusElement = document.getElementById('mainStatus');
                if (!statusElement) {
                    statusElement = document.createElement('div');
                    statusElement.id = 'mainStatus';
                    statusElement.className = 'upload-status';
                    document.querySelector('.main-content .container-fluid').prepend(statusElement);
                }

                statusElement.className = `upload-status ${type}`;
                statusElement.innerHTML = `
                    <i class="fas fa-${type === 'success' ? 'check' : type === 'error' ? 'exclamation-triangle' : 'info'}-circle me-2"></i>
                    ${message}
                `;
                statusElement.style.display = 'block';

                if (type === 'success') {
                    setTimeout(() => {
                        statusElement.style.display = 'none';
                    }, 3000);
                }
            }

            hideMainStatus() {
                const statusElement = document.getElementById('mainStatus');
                if (statusElement) {
                    statusElement.style.display = 'none';
                }
            }

            setLoginButtonState(loading) {
                const loginBtn = document.getElementById('loginBtn');
                if (loading) {
                    loginBtn.disabled = true;
                    loginBtn.innerHTML = '<div class="loading-spinner"></div><span>جارٍ تسجيل الدخول...</span>';
                } else {
                    loginBtn.disabled = false;
                    loginBtn.innerHTML = '<i class="fas fa-sign-in-alt"></i><span>تسجيل الدخول</span>';
                }
            }

            setSaveButtonState(loading) {
                const saveBtn = document.getElementById('saveProjectBtn');
                if (loading) {
                    saveBtn.disabled = true;
                    saveBtn.innerHTML = '<div class="loading-spinner me-2"></div> جاري الحفظ...';
                } else {
                    saveBtn.disabled = false;
                    saveBtn.innerHTML = '<i class="fas fa-save me-2"></i>حفظ المشروع';
                }
            }

            resetForm() {
                document.getElementById('addProjectForm').reset();
                document.getElementById('imagePreview').style.display = 'none';
                document.getElementById('uploadArea').style.display = 'block';
                document.getElementById('uploadStatus').innerHTML = '';
                this.currentImageFile = null;
            }

            // updateSystemStatus() {
            //     document.getElementById('uploadSystemStatus').innerHTML = 
            //         '<span class="text-success">نظام قاعدة البيانات ✅</span>';
            //     document.getElementById('serverStatus').innerHTML = 
            //         '<span class="text-success">متصل ✅</span>';
            //     document.getElementById('projectsCount').textContent = this.projects.length;
            //     document.getElementById('usersCount').textContent = this.users.length;
            //     document.getElementById('lastUpdate').textContent = new Date().toLocaleString('ar-EG');
            // }
            // تحديث النظام
            updateSystemStatus() {
                document.getElementById('uploadSystemStatus').innerHTML =
                    '<span class="text-success">نظام قاعدة البيانات ✅</span>';
                document.getElementById('serverStatus').innerHTML =
                    '<span class="text-success">متصل ✅</span>';
                document.getElementById('projectsCount').textContent = this.projects.length;
                document.getElementById('usersCount').textContent = this.users.length;
                document.getElementById('lastUpdate').textContent = new Date().toLocaleString('ar-EG');

                // تحديث اسم المستخدم في نموذج تغيير كلمة المرور
                if (this.currentUser && this.currentUser.username) {
                    document.getElementById('currentUsername').value = this.currentUser.username;
                }
            }
            setupEventListeners() {
                // نظام الدخول
                document.getElementById('loginForm').addEventListener('submit', async (e) => {
                    e.preventDefault();
                    const username = document.getElementById('username').value.trim();
                    const password = document.getElementById('password').value;
                    const rememberMe = document.getElementById('rememberMe').checked;

                    const success = await this.login(username, password, rememberMe);
                    if (success) {
                        this.showLoginToast('تم تسجيل الدخول بنجاح.', 'success');
                    } else {
                        this.showLoginToast('اسم المستخدم أو كلمة المرور غير صحيحة.', 'error');
                    }
                });

                // إظهار وإخفاء كلمة المرور
                const passwordInput = document.getElementById('password');
                const passwordToggle = document.getElementById('togglePassword');
                passwordToggle.addEventListener('click', () => {
                    const showing = passwordInput.type === 'text';
                    passwordInput.type = showing ? 'password' : 'text';
                    passwordToggle.innerHTML = `<i class="fas fa-${showing ? 'eye' : 'eye-slash'}" aria-hidden="true"></i>`;
                    passwordToggle.setAttribute('aria-label', showing ? 'إظهار كلمة المرور' : 'إخفاء كلمة المرور');
                    passwordToggle.setAttribute('aria-pressed', String(!showing));
                });

                // تسجيل الخروج
                document.getElementById('logoutBtn').addEventListener('click', (e) => {
                    e.preventDefault();
                    this.logout();
                });

                // التنقل بين التبويبات
                document.querySelectorAll('.nav-link[data-tab]').forEach(link => {
                    link.addEventListener('click', (e) => {
                        e.preventDefault();
                        const tabName = link.getAttribute('data-tab');
                        this.showTab(tabName);
                    });
                });

                // تصفية المشاريع
                document.getElementById('categoryFilter').addEventListener('change', (e) => {
                    this.displayProjects(e.target.value);
                });

                // إضافة مستخدم جديد
                document.getElementById('addUserForm').addEventListener('submit', async (e) => {
                    e.preventDefault();
                    const username = document.getElementById('newUsername').value;
                    const password = document.getElementById('newUserPassword').value;
                    const role = document.getElementById('newUserRole')?.value || 'editor';
                    const avatar = document.getElementById('newUserAvatar')?.files?.[0] || null;

                    try {
                        await this.addUser(username, password, role, avatar);
                        this.showMainStatus('تم إضافة المستخدم بنجاح! ✅', 'success');
                        document.getElementById('addUserForm').reset();
                    } catch (error) {
                        this.showMainStatus('فشل في إضافة المستخدم ❌', 'error');
                    }
                });

                // تغيير كلمة المرور
                document.getElementById('changePasswordForm').addEventListener('submit', async (e) => {
                    e.preventDefault();
                    const currentPassword = document.getElementById('currentPassword').value;
                    const newPassword = document.getElementById('newPassword').value;
                    const confirmPassword = document.getElementById('confirmNewPassword').value;

                    if (newPassword !== confirmPassword) {
                        this.showMainStatus('كلمات المرور غير متطابقة! ❌', 'error');
                        return;
                    }

                    try {
                        await this.changePassword(currentPassword, newPassword);
                        this.showMainStatus('تم تغيير كلمة المرور بنجاح! ✅', 'success');
                        document.getElementById('changePasswordForm').reset();
                    } catch (error) {
                        this.showMainStatus('فشل في تغيير كلمة المرور ❌', 'error');
                    }
                });

                // رفع الصور
                const uploadArea = document.getElementById('uploadArea');
                const fileInput = document.getElementById('projectImage');

                uploadArea.addEventListener('click', () => {
                    fileInput.click();
                });

                fileInput.addEventListener('change', (e) => {
                    if (e.target.files.length > 0) {
                        this.selectedProjectImages = Array.from(e.target.files);
                        this.currentImageFile = this.selectedProjectImages[0];
                        this.previewImage(this.currentImageFile);
                        this.showUploadStatus(`تم اختيار ${this.selectedProjectImages.length} صورة؛ الأولى رئيسية والبقية ستضاف للمعرض.`, 'info');
                    }
                });

                // إضافة مشروع جديد
                document.getElementById('addProjectForm').addEventListener('submit', async (e) => {
                    e.preventDefault();

                    const formData = {
                        title: document.getElementById('projectTitle').value,
                        category: document.getElementById('projectCategory').value,
                        description: document.getElementById('projectDescription').value,
                        location: document.getElementById('projectLocation').value,
                        duration: document.getElementById('projectDuration').value
                    };

                    // ----------------------------
                    // 🔍 DEBUG: تسجيل بيانات النموذج
                    console.log('📝  قبل الارسال بيانات النموذج:', formData);
                    // ------------------------------
                    if (!formData.category) {
                        this.showUploadStatus('⚠️ يرجى اختيار تصنيف للمشروع', 'warning');
                        return;
                    }

                    if (!this.currentImageFile) {
                        this.showUploadStatus('⚠️ يرجى اختيار صورة واحدة على الأقل للمشروع', 'warning');
                        return;
                    }

                    try {
                        await this.addProject(formData);
                        this.showMainStatus('تم إضافة المشروع بنجاح! ✅', 'success');
                        this.showTab('projects');
                        this.resetForm();
                    } catch (error) {
                        this.showMainStatus('فشل في إضافة المشروع ❌', 'error');
                    }
                });
            }

            async previewImage(file) {
                try {
                    this.showUploadStatus('جاري معالجة الصورة...', 'info');

                    const reader = new FileReader();
                    reader.onload = (e) => {
                        document.getElementById('previewImg').src = e.target.result;
                        document.getElementById('imagePreview').style.display = 'block';
                        document.getElementById('uploadArea').style.display = 'none';

                        document.getElementById('imageSource').textContent = '☁️ جاهزة للحفظ';
                        document.getElementById('imageSource').className = 'text-info';
                    };
                    reader.readAsDataURL(file);

                } catch (error) {
                    this.showUploadStatus('فشل في معالجة الصورة ❌', 'error');
                }
            }

            setupMobileMenu() {
                const menuBtn = document.querySelector('.mobile-menu-btn');
                const sidebar = document.getElementById('adminSidebar');
                const overlay = document.getElementById('sidebarOverlay');

                menuBtn.addEventListener('click', () => {
                    sidebar.classList.toggle('mobile-open');
                    overlay.classList.toggle('active');
                });

                overlay.addEventListener('click', () => {
                    sidebar.classList.remove('mobile-open');
                    overlay.classList.remove('active');
                });

                document.querySelectorAll('.admin-sidebar .nav-link').forEach(link => {
                    link.addEventListener('click', () => {
                        if (window.innerWidth <= 768) {
                            sidebar.classList.remove('mobile-open');
                            overlay.classList.remove('active');
                        }
                    });
                });
            }
        }

        // دالة مساعدة لإزالة الصورة
        function removeImage() {
            document.getElementById('projectImage').value = '';
            this.selectedProjectImages = [];
            document.getElementById('imagePreview').style.display = 'none';
            document.getElementById('uploadArea').style.display = 'block';
            document.getElementById('uploadStatus').innerHTML = '';
            if (window.projectManager) {
                window.projectManager.currentImageFile = null;
            }
        }

        // تهيئة النظام
        console.log('🎯 بدء تحميل نظام إدارة المشاريع...');
        const projectManager = new ProjectManager();
        window.projectManager = projectManager;
        console.log('✅ نظام إدارة المشاريع جاهز للاستخدام!');
