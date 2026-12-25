// نظام إدارة وعرض المشاريع من قاعدة البيانات - محدث للاتصال مع PHP
        class PortfolioManager {
            constructor() {
                this.projects = [];
                this.currentFilter = 'all';
                this.init();
            }

            async init() {
                console.log('🚀 بدء تحميل نظام المعرض من قاعدة البيانات...');
                await this.loadProjects();
                this.setupFilterSystem();
                this.checkForUrlFilter();
                this.setupLazyLoading();
                this.setupImageModal();
                this.startAutoRefresh();
            }

            // تحميل المشاريع من قاعدة البيانات
            async loadProjects() {
                try {
                    this.showStatus('جاري تحميل المشاريع...', 'info');
                    console.log('📥 جاري تحميل المشاريع من الخادم...');

                    const response = await fetch('api.php?action=get_projects');
                    const result = await response.json();

                    if (result.success) {
                        this.projects = result.data || [];
                        this.displayProjects(this.currentFilter);
                        this.hideStatus();
                        // إزالة رسالة عدد المشاريع
                    } else {
                        throw new Error(result.message || 'فشل في تحميل المشاريع');
                    }
                } catch (error) {
                    console.error('❌ خطأ في تحميل المشاريع:', error);
                    this.projects = [];
                    this.displayProjects(this.currentFilter);
                    this.showStatus('فشل في تحميل المشاريع من الخادم', 'error');
                }
            }

            // تحديث تلقائي للمشاريع كل 10 ثواني
            startAutoRefresh() {
                setInterval(async () => {
                    await this.refreshProjectsSilently();
                }, 10000); // 10 ثواني
            }

            // تحديث صامت للمشاريع
            async refreshProjectsSilently() {
                try {
                    const response = await fetch('api.php?action=get_projects');
                    const result = await response.json();

                    if (result.success) {
                        const newProjects = result.data || [];
                        if (JSON.stringify(this.projects) !== JSON.stringify(newProjects)) {
                            this.projects = newProjects;
                            this.displayProjects(this.currentFilter);
                            console.log('🔄 تم تحديث المشاريع تلقائياً');
                        }
                    }
                } catch (error) {
                    console.error('❌ خطأ في التحديث التلقائي:', error);
                }
            }

            displayProjects(filterCategory = 'all') {
                this.currentFilter = filterCategory;

                const container = document.getElementById('portfolio-grid');
                const noProjectsMessage = document.getElementById('noProjectsMessage');
                const imageSrc = (value) => {
                    let raw = String(value || '').trim().replace(/\\/g, '/');
                    if (!raw) return 'images/1.jpg';
                    // احتفظ بالمسارات المطلقة من جذر الموقع التي يعيدها API؛ لا تحولها إلى مسارات نسبية.
                    if (/^(https?:)?\/\//i.test(raw) || raw.startsWith('data:')) return raw;
                    if (raw.startsWith('/')) return '/' + raw.slice(1).split('/').map(encodeURIComponent).join('/');
                    raw = raw.replace(/^(?:\.\/)+/, '');
                    const match = raw.match(/(?:^|\/)uploads\/(.+)$/i);
                    return match ? new URL(`uploads/${match[1].split('/').map(encodeURIComponent).join('/')}`, window.location.href).href : new URL(raw.split('/').map(encodeURIComponent).join('/'), window.location.href).href;
                };
                let filteredProjects = this.projects;

                if (filterCategory !== 'all') {
                    filteredProjects = this.projects.filter(project => project.category === filterCategory);
                }
                // إضافة للتصحيح
                console.log('🔍 تصفية المشاريع:', {
                    filter: filterCategory,
                    allProjects: this.projects,
                    filteredProjects: filteredProjects,
                    marbleProjects: this.projects.filter(p => p.category === 'marble')
                });

                if (filteredProjects.length === 0) {
                    container.innerHTML = '';
                    noProjectsMessage.style.display = 'block';
                    return;
                } else {
                    noProjectsMessage.style.display = 'none';
                }

                container.innerHTML = filteredProjects.map((project, index) => `
                    <div class="col-lg-4 col-md-6 portfolio-column" data-category="${project.category}">
                      <div class="portfolio-item" style="animation-delay: ${index * 0.1}s">
                        <div class="portfolio-carousel" data-carousel="${project.id}">
                            <img src="${imageSrc(project.image_url)}" alt="${project.title}" class="lazy project-image carousel-active" loading="lazy" onclick="portfolioManager.openImageModal(this.src)" onerror="this.src='images/1.jpg'">
                            ${(project.gallery||[]).map(g=>`<img src="${imageSrc(g.image_url)}" alt="${project.title}" class="lazy project-image carousel-extra" loading="lazy" onclick="portfolioManager.openImageModal(this.src)">`).join('')}
                            ${(project.gallery||[]).length ? `<button class="carousel-control carousel-prev" type="button" aria-label="الصورة السابقة">‹</button><button class="carousel-control carousel-next" type="button" aria-label="الصورة التالية">›</button><span class="carousel-count">1/${project.gallery.length+1}</span>` : ''}
                        </div>
                        <div class="project-info">
                            <h4>${project.title}</h4>
                            <p>${project.description || 'لا يوجد وصف'}</p>
                            <div class="project-meta">
                                <div>
                                    ${project.location ? `<span class="badge bg-primary me-1">📍 ${project.location}</span>` : ''}
                                    ${project.duration ? `<span class="badge bg-success me-1">⏱️ ${project.duration}</span>` : ''}
                                </div>
                                
                            </div>
                        </div>
                      </div>
                    </div>
                `).join('');

                this.initializeLazyLoading();
                document.querySelectorAll('.portfolio-carousel').forEach(box=>{if(box.dataset.ready)return;box.dataset.ready='1';const slides=[...box.querySelectorAll('img')];if(slides.length<2)return;let index=0;const show=i=>{index=(i+slides.length)%slides.length;slides.forEach((im,n)=>im.classList.toggle('carousel-active',n===index));const c=box.querySelector('.carousel-count');if(c)c.textContent=`${index+1}/${slides.length}`;};box.querySelector('.carousel-prev')?.addEventListener('click',e=>{e.stopPropagation();show(index-1)});box.querySelector('.carousel-next')?.addEventListener('click',e=>{e.stopPropagation();show(index+1)});let timer=setInterval(()=>show(index+1),4500);box.addEventListener('mouseenter',()=>clearInterval(timer));box.addEventListener('mouseleave',()=>timer=setInterval(()=>show(index+1),4500));});
            }

            setupFilterSystem() {
                const filterButtons = document.querySelectorAll('.filter-buttons .btn');

                filterButtons.forEach(button => {
                    button.addEventListener('click', () => {
                        filterButtons.forEach(btn => {
                            btn.classList.remove('active', 'active-filter');
                            btn.classList.add('btn-outline-primary');
                        });

                        button.classList.add('active', 'active-filter');
                        button.classList.remove('btn-outline-primary');

                        const filterValue = button.getAttribute('data-filter');
                        this.currentFilter = filterValue;
                        this.displayProjects(filterValue);
                        this.updateUrl(filterValue);
                    });
                });

                if (this.currentFilter === 'all') {
                    const allButton = document.querySelector('[data-filter="all"]');
                    if (allButton) {
                        allButton.classList.add('active', 'active-filter');
                        allButton.classList.remove('btn-outline-primary');
                    }
                }
            }

            setupLazyLoading() {
                // سيتم تنفيذ Lazy Loading عبر خاصية loading="lazy" في HTML
            }

            initializeLazyLoading() {
                const images = document.querySelectorAll('img.lazy');

                if ('IntersectionObserver' in window) {
                    const imageObserver = new IntersectionObserver((entries) => {
                        entries.forEach(entry => {
                            if (entry.isIntersecting) {
                                const img = entry.target;
                                img.classList.add('lazy-loaded');
                                imageObserver.unobserve(img);
                            }
                        });
                    });

                    images.forEach(img => imageObserver.observe(img));
                } else {
                    // Fallback for older browsers
                    images.forEach(img => {
                        img.classList.add('lazy-loaded');
                    });
                }
            }

            setupImageModal() {
                const modal = document.getElementById('imageModal');
                const modalImg = document.getElementById('modalImage');
                const closeBtn = document.querySelector('.close-modal');

                // إغلاق Modal عند النقر على X
                closeBtn.addEventListener('click', () => {
                    modal.style.display = 'none';
                });

                // إغلاق Modal عند النقر خارج الصورة
                modal.addEventListener('click', (e) => {
                    if (e.target === modal) {
                        modal.style.display = 'none';
                    }
                });

                // إغلاق Modal بالزر Escape
                document.addEventListener('keydown', (e) => {
                    if (e.key === 'Escape' && modal.style.display === 'block') {
                        modal.style.display = 'none';
                    }
                });
            }

            openImageModal(imageSrc) {
                const modal = document.getElementById('imageModal');
                const modalImg = document.getElementById('modalImage');

                modal.style.display = 'block';
                modalImg.src = imageSrc;
            }

            checkForUrlFilter() {
                const urlParams = new URLSearchParams(window.location.search);
                const categoryFromUrl = urlParams.get('category');

                if (categoryFromUrl) {
                    this.currentFilter = categoryFromUrl;
                    this.displayProjects(categoryFromUrl);
                    this.updateActiveButton(categoryFromUrl);
                }
            }

            updateActiveButton(filterValue) {
                const filterButtons = document.querySelectorAll('.filter-buttons .btn');
                filterButtons.forEach(btn => {
                    btn.classList.remove('active', 'active-filter');
                    btn.classList.add('btn-outline-primary');

                    if (btn.getAttribute('data-filter') === filterValue) {
                        btn.classList.add('active', 'active-filter');
                        btn.classList.remove('btn-outline-primary');
                    }
                });
            }

            updateUrl(filterValue) {
                const newUrl = filterValue === 'all'
                    ? 'portfolio.html'
                    : `portfolio.html?category=${filterValue}`;
                window.history.replaceState({}, '', newUrl);
            }

            getCurrentFilter() {
                return this.currentFilter;
            }

            async refreshProjects() {
                const currentFilter = this.getCurrentFilter();
                await this.loadProjects();
                this.displayProjects(currentFilter);
                this.updateActiveButton(currentFilter);
            }

            formatDate(dateString) {
                if (!dateString) return '';
                const date = new Date(dateString);
                return date.toLocaleDateString('ar-EG', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                });
            }

            showStatus(message, type) {
                const statusElement = document.getElementById('statusMessage');
                statusElement.className = `status-message ${type}`;
                statusElement.innerHTML = `
                    <i class="fas fa-${type === 'success' ? 'check' : type === 'error' ? 'exclamation-triangle' : 'info'}-circle me-2"></i>
                    ${message}
                `;
                statusElement.style.display = 'block';
            }

            hideStatus() {
                const statusElement = document.getElementById('statusMessage');
                statusElement.style.display = 'none';
            }
        }

        // دالة للتحديث من admin
        window.updatePortfolioProjects = async function () {
            if (window.portfolioManager) {
                console.log('🔄 تحديث المشاريع من admin');
                await window.portfolioManager.refreshProjects();
            }
        };

        // دالة إلغاء التصفية
        window.clearFilter = function () {
            if (window.portfolioManager) {
                window.portfolioManager.displayProjects('all');
                window.portfolioManager.updateActiveButton('all');
                window.portfolioManager.updateUrl('all');
            }
        };

        // تهيئة النظام عند تحميل الصفحة
        document.addEventListener('DOMContentLoaded', function () {
            window.portfolioManager = new PortfolioManager();
        });
