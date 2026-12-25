(() => {
  const wait = () => {
    if (!window.projectManager) {
      setTimeout(wait, 100);
      return;
    }
    const pm = window.projectManager;
    if (pm.__enhanced) return;
    pm.__enhanced = true;
    const esc = (s) =>
      String(s ?? "").replace(
        /[&<>"']/g,
        (c) =>
          ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
          })[c],
      );
    const roleLabel = (r) => (r === "admin" ? "مدير" : "محرر");
    const req = async (data, files = {}) => {
      const f = new FormData();
      Object.entries(data).forEach(([k, v]) => f.append(k, v));
      Object.entries(files).forEach(([k, v]) => {
        if (Array.isArray(v)) v.forEach((x) => f.append(k + "[]", x));
        else if (v) f.append(k, v);
      });
      if (pm.csrfToken) f.append("csrf_token", pm.csrfToken);
      const r = await fetch("api.php", {
        method: "POST",
        body: f,
        credentials: "same-origin",
      });
      const j = await r.json();
      if (!r.ok || !j.success) throw Error(j.message || "تعذر تنفيذ العملية");
      return j;
    };
    const admin = () => pm.currentUser?.role === "admin";
    // عناصر واجهة البحث والفرز
    const toolbar = document.createElement("div");
    toolbar.className = "admin-toolbar";
    toolbar.innerHTML =
      '<input id="projectSearch" class="form-control" placeholder="ابحث باسم المشروع..." aria-label="البحث عن مشروع"><select id="projectSort" class="form-select"><option value="new">الأحدث أولاً</option><option value="old">الأقدم أولاً</option><option value="az">الاسم: أ إلى ي</option></select>';
    const list = document.getElementById("projectsList");
    list.parentElement.insertBefore(toolbar, list);
    const search = document.getElementById("projectSearch"),
      sort = document.getElementById("projectSort");
    const categorySelect = document.getElementById("categoryFilter");
    if (categorySelect) {
      const oldWrap = categorySelect.parentElement;
      toolbar.append(categorySelect);
      oldWrap.remove();
    }

    // شريط أدوات ثابت على الشاشات الكبيرة وزر عودة للأعلى على الهاتف
    const topBtn = document.createElement("button");
    topBtn.type = "button";
    topBtn.id = "adminBackToTop";
    topBtn.className = "admin-back-top";
    topBtn.innerHTML = '<i class="fas fa-arrow-up"></i>';
    topBtn.setAttribute("aria-label", "العودة إلى أعلى الصفحة");
    document.body.append(topBtn);
    topBtn.onclick = () => window.scrollTo({ top: 0, behavior: "smooth" });
    const syncToolbar = () => {
      const mobile = window.matchMedia("(max-width: 767px)").matches;
      toolbar.classList.toggle("admin-toolbar-sticky", !mobile);
      topBtn.classList.toggle("visible", mobile && window.scrollY > 350);
    };
    window.addEventListener("scroll", syncToolbar, { passive: true });
    window.addEventListener("resize", syncToolbar);
    syncToolbar();

    pm.displayProjects = function (category = "all") {
      let a = this.projects.filter(
        (x) =>
          (category === "all" || x.category === category) &&
          String(x.title)
            .toLowerCase()
            .includes((search.value || "").toLowerCase()),
      );
      if (sort.value === "old")
        a.sort((x, y) => new Date(x.created_at) - new Date(y.created_at));
      else if (sort.value === "az")
        a.sort((x, y) => String(x.title).localeCompare(String(y.title), "ar"));
      else a.sort((x, y) => new Date(y.created_at) - new Date(x.created_at));
      if (!a.length) {
        list.innerHTML =
          '<div class="col-12 text-center py-5 text-muted">لا توجد مشاريع مطابقة.</div>';
        return;
      }
      list.innerHTML = a
        .map(
          (x) =>
            `<div class="col-12 col-sm-6 col-xl-4 mb-3"><article class="card project-card h-100"><img src="${esc(x.image_url)}" class="card-img-top project-image" alt="${esc(x.title)}"><div class="card-body"><h6>${esc(x.title)}</h6><p class="small text-muted">${esc((x.description || "").slice(0, 100))}</p><span class="badge bg-primary">${esc(this.getCategoryName(x.category))}</span><div class="small text-muted mt-2">أُضيف: ${esc(this.formatDate(x.created_at))}<br>آخر تعديل: ${esc(this.formatDate(x.updated_at))}<br>بواسطة: ${esc(x.creator_name || "غير محدد")}</div><div class="small mt-2">${(x.gallery || []).length} صور إضافية</div></div><div class="card-footer d-flex gap-2"><button class="btn btn-sm btn-outline-primary flex-fill" data-edit="${x.id}"><i class="fas fa-edit"></i> تعديل</button><button class="btn btn-sm btn-outline-danger" data-delete="${x.id}"><i class="fas fa-trash"></i></button></div></article></div>`,
        )
        .join("");
    };
    search.addEventListener("input", () =>
      pm.displayProjects(document.getElementById("categoryFilter").value),
    );
    sort.addEventListener("change", () =>
      pm.displayProjects(document.getElementById("categoryFilter").value),
    );
    // محرر المشروع وصوره الإضافية
    const modal = document.createElement("div");
    modal.id = "editProjectModal";
    modal.className = "feature-modal";
    modal.innerHTML = `<div class="feature-dialog"><button class="feature-close" type="button">×</button><h5>تعديل المشروع</h5><form id="editProjectForm"><input type="hidden" name="id"><label>اسم المشروع</label><input class="form-control mb-2" name="title" required><label>التصنيف</label><select class="form-select mb-2" name="category" required><option value="tank-insulation">عزل الخزانات</option><option value="roof-insulation">عزل الأسطح</option><option value="epoxy">إيبوكسي المواقف</option><option value="marble">أعمال الرخام</option></select><label>الوصف</label><textarea class="form-control mb-2" name="description" rows="3"></textarea><label>الموقع</label><input class="form-control mb-2" name="location"><label>المدة</label><input class="form-control mb-2" name="duration"><label>استبدال الصورة الرئيسية</label><input class="form-control mb-3" type="file" name="image" accept="image/*"><button class="btn btn-primary w-100">حفظ التعديلات</button></form><hr><label>إضافة صور للمشروع</label><input id="galleryFiles" type="file" class="form-control" accept="image/*" multiple><button id="galleryUpload" class="btn btn-outline-primary mt-2 w-100">رفع الصور الإضافية</button><div id="galleryList" class="gallery-list mt-3"></div></div>`;
    document.body.append(modal);
    const close = () => modal.classList.remove("open");
    modal.querySelector(".feature-close").onclick = close;
    modal.onclick = (e) => {
      if (e.target === modal) close();
    };
    list.addEventListener("click", async (e) => {
      const del = e.target.closest("[data-delete]");
      if (del) {
        const x = pm.projects.find((p) => p.id == del.dataset.delete);
        if (
          x &&
          confirm(`هل تريد حذف المشروع «${x.title}»؟ لا يمكن التراجع.`)
        ) {
          try {
            await pm.deleteProject(x.id);
            pm.showMainStatus("تم حذف المشروع", "success");
          } catch (err) {
            pm.showMainStatus(err.message, "error");
          }
        }
        return;
      }
      const edit = e.target.closest("[data-edit]");
      if (edit) {
        const x = pm.projects.find((p) => p.id == edit.dataset.edit);
        if (!x) return;
        const f = document.getElementById("editProjectForm");
        Object.entries({
          id: x.id,
          title: x.title,
          category: x.category,
          description: x.description,
          location: x.location,
          duration: x.duration,
        }).forEach(([k, v]) => (f.elements[k].value = v || ""));
        f.dataset.id = x.id;
        renderGallery(x);
        modal.classList.add("open");
      }
    });
    function renderGallery(x) {
      const box = document.getElementById("galleryList");
      box.innerHTML =
        (x.gallery || [])
          .map(
            (g) =>
              `<div class="gallery-item"><img src="${esc(g.image_url)}"><button type="button" data-gallery-delete="${g.id}" aria-label="حذف الصورة">×</button></div>`,
          )
          .join("") || '<small class="text-muted">لا توجد صور إضافية.</small>';
    }
    document
      .getElementById("editProjectForm")
      .addEventListener("submit", async (e) => {
        e.preventDefault();
        const f = e.currentTarget,
          d = new FormData(f);
        d.append("action", "update_project");
        if (pm.csrfToken) d.append("csrf_token", pm.csrfToken);
        try {
          const r = await fetch("api.php", {
              method: "POST",
              body: d,
              credentials: "same-origin",
            }),
            j = await r.json();
          if (!j.success) throw Error(j.message);
          close();
          await pm.loadProjects();
          pm.showMainStatus("تم تحديث المشروع بنجاح", "success");
        } catch (err) {
          alert(err.message);
        }
      });
    document.getElementById("galleryUpload").onclick = async () => {
      const files = [...document.getElementById("galleryFiles").files];
      if (!files.length) return alert("اختر صورة واحدة على الأقل");
      try {
        await req(
          {
            action: "add_project_images",
            project_id: document.querySelector("#editProjectForm [name=id]")
              .value,
          },
          { images: files },
        );
        await pm.load();
        renderGallery(
          pm.projects.find(
            (x) =>Projects
              x.id ==
              document.querySelector("#editProjectForm [name=id]").value,
          ),
        );
        document.getElementById("galleryFiles").value = "";
      } catch (e) {
        alert(e.message);
      }
    };
    document
      .getElementById("galleryList")
      .addEventListener("click", async (e) => {
        const b = e.target.closest("[data-gallery-delete]");
        if (!b || !confirm("حذف هذه الصورة؟")) return;
        try {
          await req({
            action: "delete_project_image",
            id: b.dataset.galleryDelete,
          });
          await pm.loadProjects();
          const id = document.querySelector("#editProjectForm [name=id]").value;
          renderGallery(pm.projects.find((x) => x.id == id));
        } catch (err) {
          alert(err.message);
        }
      });
    // شريط المستخدم
    const header = document.querySelector(
      ".admin-header .container-fluid .d-flex",
    );
    const profile = document.createElement("div");
    profile.className = "admin-profile";
    profile.id = "adminProfile";
    profile.innerHTML =
      '<span class="profile-avatar" id="profileAvatar"><i class="fas fa-user"></i></span><span><b id="profileName">—</b><small id="profileRole">—</small></span>';
    header.append(profile);
    const oldUpdate = pm.updateUserInterface.bind(pm);
    pm.updateUserInterface = function () {
      oldUpdate();
      document.getElementById("profileName").textContent =
        this.currentUser?.username || "";
      document.getElementById("profileRole").textContent = roleLabel(
        this.currentUser?.role,
      );
      const av = document.getElementById("profileAvatar");
      if (av) {
        av.innerHTML = this.currentUser?.avatar_url
          ? `<img src="${esc(this.currentUser.avatar_url)}" alt="" class="avatar-img">`
          : '<i class="fas fa-user"></i>';
      }
      const sl = document.querySelector('[data-tab="settings"]');
      if (sl)
        sl.style.display = this.currentUser?.role === "admin" ? "" : "none";
    };
    // الإحصائيات الحديثة
    const statsTab = document.getElementById("stats-tab");
    const extra = document.createElement("section");
    extra.className = "card mt-4";
    extra.innerHTML =
      '<div class="card-body"><div id="dashboardCounts" class="dashboard-counts"></div><h5>أحدث المشاريع</h5><div id="latestProjects"></div><h5 class="mt-4">توزيع المشاريع حسب التصنيف</h5><canvas id="categoryChart" height="120"></canvas></div>';
    statsTab.append(extra);
    const oldStats = pm.updateStats.bind(pm);
    pm.updateStats = async function () {
      oldStats();
      try {
        const r = await fetch("api.php?action=dashboard_stats", {
            credentials: "same-origin",
          }),
          j = await r.json();
        if (!j.success) return;
        document.getElementById("dashboardCounts").innerHTML =
          `<div><b>${j.data.projects}</b><small>إجمالي المشاريع</small></div><div><b>${j.data.users}</b><small>المستخدمون</small></div>`;
        document.getElementById("latestProjects").innerHTML = j.data.latest
          .map(
            (x) =>
              `<div class="latest-row"><span>${esc(x.title)}</span><small>${esc(x.creator || "—")} · ${esc(this.formatDate(x.created_at))}</small></div>`,
          )
          .join("");
        const labels = j.data.categories.map((x) =>
            this.getCategoryName(x.category),
          ),
          values = j.data.categories.map((x) => Number(x.total));
        if (window.categoryChart) window.categoryChart.destroy();
        window.categoryChart = new Chart(
          document.getElementById("categoryChart"),
          {
            type: "bar",
            data: {
              labels,
              datasets: [
                {
                  label: "عدد المشاريع",
                  data: values,
                  backgroundColor: "#2764a5",
                },
              ],
            },
            options: {
              responsive: true,
              plugins: { legend: { display: false } },
            },
          },
        );
      } catch (e) {
        console.warn(e);
      }
    };
    // معلومات الدور وسجل الدخول وإدارة الصلاحيات
    const usersOld = pm.displayUsers.bind(pm);
    pm.displayUsers = function () {
      usersOld();
      if (!admin()) return;
      this.users.forEach((u) => {
        const row = [
          ...document.querySelectorAll("#usersList .user-item"),
        ].find(
          (el) => el.querySelector("strong")?.textContent.trim() === u.username,
        );
        if (!row) return;
        const actions = row.querySelector(".btn-group");
        if (actions) {
          const sel = document.createElement("select");
          sel.className = "form-select form-select-sm role-select";
          sel.innerHTML = `<option value="editor" ${u.role === "editor" ? "selected" : ""}>محرر</option><option value="admin" ${u.role === "admin" ? "selected" : ""}>مدير</option>`;
          sel.disabled = Number(u.id) === Number(this.currentUser?.id);
          sel.onchange = async () => {
            try {
              await req({
                action: "update_user_role",
                id: u.id,
                role: sel.value,
              });
              await this.loadUsers();
            } catch (e) {
              alert(e.message);
            }
          };
          actions.prepend(sel);
        }
        const info = row.querySelector("small");
        if (info)
          info.textContent = `${roleLabel(u.role)} · آخر دخول: ${u.last_login_at ? this.formatDate(u.last_login_at) : "لم يسجل"}`;
        const del = row.querySelector(".btn-outline-danger");
        if (del && Number(u.id) === Number(this.currentUser?.id)) {
          del.disabled = true;
          del.title = "لا يمكن حذف حسابك الحالي";
        }
      });
    };
    // إخفاء إدارة المستخدمين عن المحرر
    const oldLoadUsers = pm.loadUsers.bind(pm);
    pm.loadUsers = async function () {
      if (!admin()) {
        this.users = [];
        return;
      }
      await oldLoadUsers();
    };
    // signup لأول تثبيت فقط
    fetch("api.php?action=signup_status")
      .then((r) => r.json())
      .then((j) => {
        if (j.registration_open) {
          const a = document.createElement("a");
          a.href = "#";
          a.id = "firstSignupLink";
          a.className = "d-block text-center mt-3";
          a.textContent = "إنشاء حساب المدير الأول";
          document.querySelector(".login-container").append(a);
          a.onclick = (e) => {
            e.preventDefault();
            const username = prompt("اسم المستخدم للمدير الأول:");
            if (!username) return;
            const password = prompt("كلمة المرور (10 أحرف على الأقل):");
            if (!password) return;
            const fd = new FormData();
            fd.append("action", "first_admin_signup");
            fd.append("username", username);
            fd.append("password", password);
            fetch("api.php", {
              method: "POST",
              body: fd,
              credentials: "same-origin",
            })
              .then((r) => r.json())
              .then((x) => {
                if (!x.success) throw Error(x.message);
                pm.currentUser = {
                  id: x.id,
                  username: x.username,
                  role: "admin",
                };
                pm.csrfToken = x.csrf_token;
                pm.showAdminPanel();
                pm.loadProjects();
                pm.loadUsers();
                pm.updateUserInterface();
              })
              .catch((x) => alert(x.message));
          };
        }
      });
    // refresh identity on login response object
    const login = pm.login.bind(pm);
    pm.login = async function (u, p) {
      const ok = await login(u, p);
      if (ok) {
        const r = await fetch("api.php?action=auth_status", {
            credentials: "same-origin",
          }),
          j = await r.json();
        this.currentUser = {
          id: j.id,
          username: j.username,
          role: j.role,
          avatar_url: j.avatar_url,
        };
        this.updateUserInterface();
        await this.loadUsers();
      }
      return ok;
    };
    const originalCheck = pm.checkLogin.bind(pm);
    pm.checkLogin = async function () {
      await originalCheck();
      if (this.currentUser) {
        const r = await fetch("api.php?action=auth_status", {
            credentials: "same-origin",
            cache: "no-store",
          }),
          j = await r.json();
        this.currentUser = {
          id: j.id,
          username: j.username,
          role: j.role,
          avatar_url: j.avatar_url,
        };
        this.updateUserInterface();
        await this.loadUsers();
        applyRoleUI();
      }
    };
    pm.updateUserInterface();
    const applyRoleUI = () => {
      const settingsLink = document.querySelector('[data-tab="settings"]');
      if (settingsLink) settingsLink.style.display = admin() ? "" : "none";
    };
    applyRoleUI();
    const oldPanel = pm.showAdminPanel.bind(pm);
    pm.showAdminPanel = function () {
      oldPanel();
      applyRoleUI();
    };
    setTimeout(async () => {
      if (pm.currentUser) {
        try {
          const r = await fetch("api.php?action=auth_status", {
              credentials: "same-origin",
              cache: "no-store",
            }),
            j = await r.json();
          if (j.authenticated) {
            pm.currentUser = {
              id: j.id,
              username: j.username,
              role: j.role,
              avatar_url: j.avatar_url,
            };
            pm.updateUserInterface();
            await pm.loadUsers();
            applyRoleUI();
          }
        } catch (e) {}
      }
    }, 350);
  };
  wait();
})();
