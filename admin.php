<?php
require_once __DIR__ . '/auth.php';
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
?>
<!DOCTYPE html>

<html dir="rtl" lang="ar">

<head>
    <meta charset="utf-8" />
    <meta content="width=device-width, initial-scale=1.0" name="viewport" />
    <meta content="لوحة تحكم إدارة مشاريع معرض اعمال | Portfolio - نظام إدارة محتوى متكامل" name="description" />
    <meta content="noindex, nofollow" name="robots" />
    <title>لوحة التحكم - إدارة المشاريع | معرض اعمال | Portfolio</title>
    <!-- تحسين تحميل CSS -->
    <link as="style" data-inline-event-load="admin-event-1"
        href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.rtl.min.css" rel="preload" />
    <link as="style" data-inline-event-load="admin-event-2"
        href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" rel="preload" />
    <noscript>
        <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.rtl.min.css" rel="stylesheet" />
        <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" rel="stylesheet" />
    </noscript>
    <link href="css/admin.css" rel="stylesheet" />
    <link href="css/admin-enhancements.css?v=3" rel="stylesheet" />
    <script src="js/admin-events.js"></script>
</head>

<body>
    <!-- شاشة الدخول -->
    <main class="login-page" id="loginScreen">
        <section class="login-container" aria-labelledby="loginTitle">
            <div class="login-brand">
                <img src="images/logo.jpg" alt="شعار معرض الأعمال" class="login-logo" />
                <span class="login-brand-name">معرض اعمال | Portfolio</span>
            </div>

            <header class="login-heading">
                <h1 id="loginTitle">مرحباً بعودتك</h1>
                <p>سجّل الدخول للوصول إلى لوحة إدارة أعمالك.</p>
            </header>

            <form id="loginForm" autocomplete="on">
                <div class="login-field mb-3">
                    <label class="form-label" for="username">اسم المستخدم</label>
                    <div class="login-input-wrap">
                        <i class="fas fa-user" aria-hidden="true"></i>
                        <input class="form-control" id="username" name="username" required
                            type="text" autocomplete="username" placeholder="أدخل اسم المستخدم" />
                    </div>
                </div>

                <div class="login-field mb-3">
                    <label class="form-label" for="password">كلمة المرور</label>
                    <div class="login-input-wrap password-input-wrap">
                        <i class="fas fa-lock" aria-hidden="true"></i>
                        <input class="form-control" id="password" name="password" required
                            type="password" autocomplete="current-password" placeholder="أدخل كلمة المرور" />
                        <button class="password-toggle" id="togglePassword" type="button"
                            aria-label="إظهار كلمة المرور" aria-pressed="false">
                            <i class="fas fa-eye" aria-hidden="true"></i>
                        </button>
                    </div>
                </div>

                <div class="login-options">
                    <label class="remember-option" for="rememberMe">
                        <input type="checkbox" id="rememberMe" name="remember_me" value="1" />
                        <span>تذكرني</span>
                    </label>
                </div>

                <button class="btn btn-custom login-submit w-100" id="loginBtn" type="submit">
                    <i class="fas fa-sign-in-alt"></i>
                    <span>تسجيل الدخول</span>
                </button>
            </form>

            <a class="back-to-site" href="index.html">
                <i class="fas fa-arrow-right" aria-hidden="true"></i>
                العودة إلى الصفحة الرئيسية
            </a>
            <p class="login-footer">منطقة مخصصة لإدارة محتوى الموقع</p>
        </section>
    </main>
    <div class="login-toast-container" id="loginToastContainer" aria-live="polite" aria-atomic="true"></div>
    <!-- لوحة التحكم الرئيسية -->
    <div id="adminPanel">
        <!-- زر القائمة للموبايل -->
        <div class="admin-header">
            <div class="container-fluid">
                <div class="d-flex align-items-center">
                    <button class="mobile-menu-btn me-3">
                        <i class="fas fa-bars"></i>
                    </button>
                    <h4 class="mb-0" id="pageTitle">إدارة المشاريع</h4>
                </div>
            </div>
        </div>
        <!-- طبقة التعتيم للموبايل -->
        <div class="sidebar-overlay" id="sidebarOverlay"></div>
        <!-- الشريط الجانبي -->
        <div class="admin-sidebar" id="adminSidebar">
            <div class="p-3 text-center border-bottom">
                <!-- <i class="fas fa-hard-hat fa-2x text-warning mb-2"></i> -->
                <img alt="معرض اعمال | Portfolio" class="logo-img" src="images/logo.jpg" />
                <h6 class="mb-0">معرض اعمال | Portfolio</h6>
                <small>لوحة إدارة المشاريع</small>
            </div>
            <nav class="nav flex-column">
                <a class="nav-link active" data-tab="projects">
                    <i class="fas fa-images me-2"></i>إدارة المشاريع
                </a>
                <a class="nav-link" data-tab="add-project">
                    <i class="fas fa-plus me-2"></i>إضافة مشروع
                </a>
                <a class="nav-link" data-tab="stats">
                    <i class="fas fa-chart-bar me-2"></i>الإحصائيات
                </a>
                <a class="nav-link" data-tab="settings">
                    <i class="fas fa-cog me-2"></i>الإعدادات
                </a>
                <a class="nav-link" id="logoutBtn">
                    <i class="fas fa-sign-out-alt me-2"></i>تسجيل الخروج
                </a>
            </nav>
        </div>
        <!-- المحتوى الرئيسي -->
        <div class="main-content">
            <div class="container-fluid mt-4 mobile-scroll">
                <!-- قسم إدارة المشاريع -->
                <div class="tab-content" id="projects-tab">
                    <div class="d-flex justify-content-between align-items-center mb-4 flex-column flex-md-row">
                        <h5 class="mb-3 mb-md-0">المشاريع الحالية</h5>
                        <div class="filter-buttons">
                            <select class="form-select" id="categoryFilter">
                                <option value="all">جميع التصنيفات</option>
                                <option value="tank-insulation">عزل الخزانات</option>
                                <option value="roof-insulation">عزل الأسطح</option>
                                <option value="epoxy">إيبوكسي المواقف</option>
                                <option value="marble">اعمال الرخام </option>
                            </select>
                        </div>
                    </div>
                    <div class="row" id="projectsList">
                        <!-- سيتم ملؤها بالJavaScript -->
                    </div>
                </div>
                <!-- قسم إضافة مشروع -->
                <div class="tab-content" id="add-project-tab">
                    <div class="row justify-content-center">
                        <div class="col-12 col-lg-8">
                            <div class="card">
                                <div class="card-header bg-primary text-white">
                                    <h5 class="card-title mb-0">
                                        <i class="fas fa-plus me-2"></i>إضافة مشروع جديد
                                    </h5>
                                </div>
                                <div class="card-body">
                                    <form id="addProjectForm">
                                        <div class="mb-3">
                                            <label class="form-label" for="projectTitle">
                                                اسم المشروع <span class="text-danger">*</span>
                                            </label>
                                            <input class="form-control" id="projectTitle" placeholder="أدخل اسم المشروع"
                                                required="" type="text" />
                                        </div>
                                        <div class="mb-3">
                                            <label class="form-label" for="projectCategory">
                                                التصنيف <span class="text-danger">*</span>
                                            </label>
                                            <select class="form-select" id="projectCategory" required="">
                                                <option value="">اختر التصنيف</option>
                                                <option value="tank-insulation">عزل الخزانات</option>
                                                <option value="roof-insulation">عزل الأسطح</option>
                                                <option value="epoxy">إيبوكسي المواقف</option>
                                                <option value="marble">أعمال الرخام</option>
                                            </select>
                                        </div>
                                        <div class="mb-3">
                                            <label class="form-label" for="projectDescription">
                                                وصف المشروع <span class="text-danger">*</span>
                                            </label>
                                            <textarea class="form-control" id="projectDescription"
                                                placeholder="أدخل وصف مفصل للمشروع" required="" rows="3"></textarea>
                                        </div>
                                        <div class="mb-3">
                                            <label class="form-label">
                                                صور المشروع <span class="text-danger">*</span> <small class="text-muted">يمكن اختيار صورة واحدة أو عدة صور</small>
                                            </label>
                                            <div id="uploadStatus"></div>
                                            <div class="upload-area" id="uploadArea">
                                                <i class="fas fa-cloud-upload-alt fa-3x text-primary mb-3"></i>
                                                <h5>اسحب وأفلت الصورة هنا</h5>
                                                <p class="text-muted">أو انقر لاختيار صورة</p>
                                                <input accept="image/*" class="extracted-inline-style-admin-105"
                                                    id="projectImage" type="file" multiple accept="image/*" />
                                            </div>
                                            <div class="mt-3 text-center extracted-inline-style-admin-106"
                                                id="imagePreview">
                                                <img class="img-thumbnail extracted-inline-style-admin-107"
                                                    id="previewImg" />
                                                <div class="mt-2">
                                                    <small class="text-muted" id="imageSource"></small>
                                                </div>
                                                <br />
                                                <button class="btn btn-sm btn-danger mt-2"
                                                    data-inline-event-click="admin-event-4" type="button">
                                                    <i class="fas fa-times"></i> إزالة الصورة
                                                </button>
                                            </div>
                                        </div>
                                        <div class="row">
                                            <div class="col-md-6">
                                                <div class="mb-3">
                                                    <label class="form-label" for="projectLocation">موقع
                                                        المشروع</label>
                                                    <input class="form-control" id="projectLocation"
                                                        placeholder="مثال: الرياض" type="text" />
                                                </div>
                                            </div>
                                            <div class="col-md-6">
                                                <div class="mb-3">
                                                    <label class="form-label" for="projectDuration">مدة
                                                        التنفيذ</label>
                                                    <input class="form-control" id="projectDuration"
                                                        placeholder="مثال: 10 أيام" type="text" />
                                                </div>
                                            </div>
                                        </div>
                                        <div class="text-center">
                                            <button class="btn btn-custom btn-lg me-2 mb-2" id="saveProjectBtn"
                                                type="submit">
                                                <i class="fas fa-save me-2"></i>حفظ المشروع
                                            </button>
                                            <button class="btn btn-secondary btn-lg mb-2"
                                                data-inline-event-click="admin-event-5" type="button">
                                                <i class="fas fa-arrow-right me-2"></i>رجوع
                                            </button>
                                        </div>
                                    </form>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <!-- قسم الإحصائيات -->
                <div class="tab-content" id="stats-tab">
                    <div class="row">
                        <div class="col-md-3 col-6">
                            <div class="stats-card">
                                <div class="text-center">
                                    <i class="fas fa-images fa-2x mb-2"></i>
                                    <h3 id="totalProjects">0</h3>
                                    <p>إجمالي المشاريع</p>
                                </div>
                            </div>
                        </div>
                        <div class="col-md-3 col-6">
                            <div class="stats-card success">
                                <div class="text-center">
                                    <i class="fas fa-water fa-2x mb-2"></i>
                                    <h3 id="tankProjects">0</h3>
                                    <p>عزل الخزانات</p>
                                </div>
                            </div>
                        </div>
                        <div class="col-md-3 col-6">
                            <div class="stats-card warning">
                                <div class="text-center">
                                    <i class="fas fa-home fa-2x mb-2"></i>
                                    <h3 id="roofProjects">0</h3>
                                    <p>عزل الأسطح</p>
                                </div>
                            </div>
                        </div>
                        <div class="col-md-3 col-6">
                            <div class="stats-card info">
                                <div class="text-center">
                                    <i class="fas fa-car fa-2x mb-2"></i>
                                    <h3 id="epoxyProjects">0</h3>
                                    <p>إيبوكسي المواقف</p>
                                </div>
                            </div>
                        </div>
                        <div class="col-md-3 col-6">
                            <div class="stats-card info">
                                <div class="text-center">
                                    <i class="fas fa-car fa-2x mb-2"></i>
                                    <h3 id="marbleProjects">0</h3>
                                    <p> اعمال الرخام </p>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="row mt-4">
                        <div class="col-12">
                            <div class="card">
                                <div class="card-header">
                                    <h5 class="card-title mb-0">
                                        <i class="fas fa-chart-bar me-2"></i>نظرة عامة على المشاريع
                                    </h5>
                                </div>
                                <div class="card-body">
                                    <div class="extracted-inline-style-admin-166" id="projectsChart">
                                        <canvas id="chartCanvas"></canvas>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <!-- قسم الإعدادات -->
                <div class="tab-content" id="settings-tab">
                    <div class="row justify-content-center">
                        <div class="col-12 col-lg-8">
                            <div class="card">
                                <div class="card-header">
                                    <h5 class="card-title mb-0">إعدادات النظام</h5>
                                </div>
                                <div class="card-body">
                                    <!-- قسم إدارة المستخدمين -->
                                    <div class="settings-section">
                                        <h6><i class="fas fa-users me-2"></i>إدارة المستخدمين</h6>
                                        <!-- إضافة مستخدم جديد -->
                                        <div class="mb-4">
                                            <h6 class="text-primary mb-3">إضافة مستخدم جديد</h6>
                                            <form id="addUserForm">
                                                <div class="row">
                                                    <div class="col-md-6">
                                                        <div class="mb-3">
                                                            <label class="form-label">اسم المستخدم الجديد</label>
                                                            <input class="form-control" id="newUsername"
                                                                placeholder="أدخل اسم المستخدم" required=""
                                                                type="text" />
                                                        </div>
                                                    </div>
                                                    <div class="col-md-6">
                                                        <div class="mb-3">
                                                            <label class="form-label">كلمة المرور</label>
                                                            <input class="form-control" id="newUserPassword"
                                                                placeholder="أدخل كلمة المرور" required=""
                                                                type="password" />
                                                        </div>
                                                    </div>
                                                    <div class="col-md-6"><div class="mb-3"><label class="form-label" for="newUserRole">نوع المستخدم</label><select class="form-select" id="newUserRole"><option value="editor">محرر</option><option value="admin">مدير</option></select></div></div>
                                                    <div class="col-md-6"><div class="mb-3"><label class="form-label" for="newUserAvatar">صورة المستخدم (اختياري)</label><input class="form-control" id="newUserAvatar" type="file" accept="image/*"></div></div>
                                                </div>
                                                <div class="text-center">
                                                    <button class="btn btn-success" type="submit">
                                                        <i class="fas fa-user-plus me-2"></i>إضافة مستخدم
                                                    </button>
                                                </div>
                                            </form>
                                        </div>
                                        <!-- قائمة المستخدمين -->
                                        <div class="mb-4">
                                            <h6 class="text-primary mb-3">المستخدمون الحاليون</h6>
                                            <div class="user-list" id="usersList">
                                                <!-- سيتم ملؤها بالJavaScript -->
                                            </div>
                                        </div>
                                    </div>
                                    <!-- قسم تغيير كلمة المرور -->
                                    <!-- <div class="settings-section">
                                        <h6><i class="fas fa-key me-2"></i>تغيير كلمة المرور</h6>
                                        <form id="changePasswordForm">
                                            <div class="mb-3">
                                                <label class="form-label">اسم المستخدم الحالي</label>
                                                <input type="text" class="form-control" id="currentUsername"
                                                    value="admin" readonly>
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label">كلمة المرور الحالية</label>
                                                <input type="password" class="form-control" id="currentPassword"
                                                    placeholder="أدخل كلمة المرور الحالية" required>
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label">كلمة المرور الجديدة</label>
                                                <input type="password" class="form-control" id="newPassword"
                                                    placeholder="أدخل كلمة المرور الجديدة" required>
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label">تأكيد كلمة المرور الجديدة</label>
                                                <input type="password" class="form-control" id="confirmNewPassword"
                                                    placeholder="أعد إدخال كلمة المرور الجديدة" required>
                                            </div>
                                            <div class="text-center">
                                                <button type="submit" class="btn btn-custom">
                                                    <i class="fas fa-save me-2"></i>تغيير كلمة المرور
                                                </button>
                                            </div>
                                        </form>
                                    </div> -->
                                    <!-- قسم تغيير كلمة المرور -->
                                    <div class="settings-section">
                                        <h6><i class="fas fa-key me-2"></i>تغيير كلمة المرور</h6>
                                        <form id="changePasswordForm">
                                            <div class="mb-3">
                                                <label class="form-label">اسم المستخدم الحالي</label>
                                                <input class="form-control" id="currentUsername" readonly=""
                                                    type="text" />
                                                <small class="text-muted">سيتم تغيير كلمة مرور المستخدم المسجل
                                                    حاليًا</small>
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label">كلمة المرور الحالية</label>
                                                <input class="form-control" id="currentPassword"
                                                    placeholder="أدخل كلمة المرور الحالية" required=""
                                                    type="password" />
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label">كلمة المرور الجديدة</label>
                                                <input class="form-control" id="newPassword"
                                                    placeholder="أدخل كلمة المرور الجديدة" required=""
                                                    type="password" />
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label">تأكيد كلمة المرور الجديدة</label>
                                                <input class="form-control" id="confirmNewPassword"
                                                    placeholder="أعد إدخال كلمة المرور الجديدة" required=""
                                                    type="password" />
                                            </div>
                                            <div class="text-center">
                                                <button class="btn btn-custom" type="submit">
                                                    <i class="fas fa-save me-2"></i>تغيير كلمة المرور
                                                </button>
                                            </div>
                                        </form>
                                    </div>
                                    <!-- قسم إدارة البيانات -->
                                    <div class="settings-section">
                                        <h6><i class="fas fa-database me-2"></i>إدارة البيانات</h6>
                                        <div class="card bg-light">
                                            <div class="card-body">
                                                <small>
                                                    <strong>نظام التخزين:</strong>
                                                    <span id="uploadSystemStatus">جاري التحقق...</span>
                                                    <br />
                                                    <strong>المشاريع المحفوظة:</strong>
                                                    <span id="projectsCount">0</span> مشروع
                                                    <br />
                                                    <strong>المستخدمون المسجلون:</strong>
                                                    <span id="usersCount">0</span> مستخدم
                                                    <br />
                                                    <strong>حالة الخادم:</strong>
                                                    <span id="serverStatus">جاري الفحص...</span>
                                                    <br />
                                                    <strong>آخر تحديث:</strong>
                                                    <span id="lastUpdate">-</span>
                                                </small>
                                            </div>
                                        </div>
                                        <div class="mt-3">
                                            <button class="btn btn-sm btn-outline-success w-100 mb-2"
                                                data-inline-event-click="admin-event-6">
                                                <i class="fas fa-download me-1"></i>تصدير البيانات
                                            </button>
                                            <button class="btn btn-sm btn-outline-danger w-100"
                                                data-inline-event-click="admin-event-7">
                                                <i class="fas fa-trash me-1"></i>مسح جميع البيانات
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    <script src="js/admin-01.js?v=3"></script>
    <script src="js/admin-enhancements.js?v=3"></script>
</body>

</html>