// متغيرات عامة
let currentUser = null;
let allFonts = [];
let filteredFonts = [];
let currentFilters = {
    search: '',
    category: 'all',
    priceRange: 'all',
    sortBy: 'newest'
};

// تهيئة الصفحة
document.addEventListener('DOMContentLoaded', function() {
    initializeIcons();
    initializeAuth();
    initializeEventListeners();
    loadFonts();
    createFloatingParticles();
});

// تهيئة الأيقونات
function initializeIcons() {
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
}

// تهيئة المصادقة
function initializeAuth() {
    auth.onAuthStateChanged(user => {
        currentUser = user;
        updateUserInterface();
    });
}

// تحديث واجهة المستخدم
function updateUserInterface() {
    const userSection = document.getElementById('user-section');
    
    if (currentUser) {
        userSection.innerHTML = `
            <div class="user-info">
                <img src="${currentUser.photoURL}" alt="${currentUser.displayName}" class="user-avatar">
                <span class="user-name">${currentUser.displayName}</span>
            </div>
            ${currentUser.email === ADMIN_EMAIL ? `
                <a href="admin.html" class="btn btn-secondary">
                    <i data-lucide="settings"></i>
                    لوحة التحكم
                </a>
            ` : ''}
            <button id="logout-btn" class="btn btn-danger">
                <i data-lucide="log-out"></i>
                تسجيل خروج
            </button>
        `;
        
        // إضافة مستمع لزر تسجيل الخروج
        document.getElementById('logout-btn').addEventListener('click', handleLogout);
    } else {
        userSection.innerHTML = `
            <button id="login-btn" class="btn btn-primary">
                <i data-lucide="log-in"></i>
                تسجيل دخول
            </button>
        `;
        
        // إضافة مستمع لزر تسجيل الدخول
        document.getElementById('login-btn').addEventListener('click', handleLogin);
    }
    
    initializeIcons();
}

// تسجيل الدخول
async function handleLogin() {
    try {
        await auth.signInWithPopup(provider);
        showToast('success', 'مرحباً!', 'تم تسجيل الدخول بنجاح');
    } catch (error) {
        console.error('Login error:', error);
        showToast('error', 'خطأ', 'فشل في تسجيل الدخول');
    }
}

// تسجيل الخروج
function handleLogout() {
    auth.signOut();
    showToast('info', 'وداعاً', 'تم تسجيل الخروج');
}

// تهيئة مستمعات الأحداث
function initializeEventListeners() {
    // البحث
    const searchInput = document.getElementById('search-input');
    const clearSearch = document.getElementById('clear-search');
    
    searchInput.addEventListener('input', function() {
        currentFilters.search = this.value;
        updateClearButton();
        debounce(filterFonts, 300)();
    });
    
    clearSearch.addEventListener('click', function() {
        searchInput.value = '';
        currentFilters.search = '';
        updateClearButton();
        filterFonts();
    });
    
    // أزرار الفلترة
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            // إزالة الفئة النشطة من جميع الأزرار
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            // إضافة الفئة النشطة للزر المحدد
            this.classList.add('active');
            
            currentFilters.category = this.dataset.filter;
            filterFonts();
        });
    });
    
    // الفلترة المتقدمة
    const advancedToggle = document.getElementById('advanced-filter-toggle');
    const advancedPanel = document.querySelector('.advanced-filter-panel');
    
    advancedToggle.addEventListener('click', function() {
        const isOpen = advancedPanel.classList.contains('show');
        
        if (isOpen) {
            advancedPanel.classList.remove('show');
            this.classList.remove('active');
        } else {
            advancedPanel.classList.add('show');
            this.classList.add('active');
        }
    });
    
    // فلاتر متقدمة
    document.getElementById('price-filter').addEventListener('change', function() {
        currentFilters.priceRange = this.value;
        filterFonts();
    });
    
    document.getElementById('sort-filter').addEventListener('change', function() {
        currentFilters.sortBy = this.value;
        filterFonts();
    });
    
    // إعادة تعيين الفلاتر
    document.getElementById('reset-filters').addEventListener('click', resetFilters);
    
    // إغلاق المودال
    document.getElementById('close-modal').addEventListener('click', closeModal);
    document.getElementById('font-modal').addEventListener('click', function(e) {
        if (e.target === this) closeModal();
    });
    
    // معاينة النص
    document.getElementById('preview-text').addEventListener('input', updateLivePreview);
    document.getElementById('font-size-slider').addEventListener('input', updateFontSize);
}

// تحديث زر المسح
function updateClearButton() {
    const clearBtn = document.getElementById('clear-search');
    const hasText = document.getElementById('search-input').value.length > 0;
    
    if (hasText) {
        clearBtn.classList.add('show');
    } else {
        clearBtn.classList.remove('show');
    }
}

// تأخير تنفيذ الدالة
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// تحميل الخطوط
async function loadFonts() {
    try {
        showLoading(true);
        
        const response = await fetch(`${API_URL}?action=get_fonts`);
        const data = await response.json();
        
        if (data.success) {
            allFonts = data.fonts || [];
            filteredFonts = [...allFonts];
            displayFonts();
            updateResultsCounter();
        } else {
            throw new Error(data.message || 'فشل في تحميل الخطوط');
        }
    } catch (error) {
        console.error('Error loading fonts:', error);
        showToast('error', 'خطأ', 'فشل في تحميل الخطوط');
    } finally {
        showLoading(false);
    }
}

// عرض الخطوط
function displayFonts() {
    const grid = document.getElementById('fonts-grid');
    
    if (filteredFonts.length === 0) {
        grid.innerHTML = `
            <div class="no-results">
                <div class="no-results-icon">😔</div>
                <h3>لا توجد نتائج</h3>
                <p>جرب البحث بكلمات مختلفة أو قم بتعديل الفلاتر</p>
            </div>
        `;
        return;
    }
    
    grid.innerHTML = filteredFonts.map(font => createFontCard(font)).join('');
    
    // تطبيق تأثيرات الحركة
    animateFontCards();
    
    // إعادة تهيئة الأيقونات
    initializeIcons();
}

// إنشاء بطاقة خط
function createFontCard(font) {
    return `
        <div class="font-card" onclick="openFontModal('${font.id}')">
            <div class="font-image">
                <img src="${font.preview_images[0]}" alt="${font.name}" loading="lazy">
                <div class="price-badge ${font.is_free ? 'free' : 'paid'}">
                    ${font.is_free ? 'مجاني' : `$${font.price}`}
                </div>
            </div>
            <div class="font-info">
                <div class="font-name">${font.name}</div>
                <div class="font-name-ar">${font.name_ar}</div>
                <div class="font-description">${font.description || 'وصف غير متوفر'}</div>
                <div class="font-stats">
                    <span class="download-count">${font.download_count} تحميل</span>
                    <button class="preview-btn" onclick="event.stopPropagation(); openFontModal('${font.id}')">
                        <i data-lucide="eye"></i>
                        معاينة
                    </button>
                </div>
            </div>
        </div>
    `;
}

// تطبيق تأثيرات الحركة على البطاقات
function animateFontCards() {
    const cards = document.querySelectorAll('.font-card');
    
    cards.forEach((card, index) => {
        // إعادة تعيين الحالة
        card.classList.remove('loaded');
        
        // تطبيق التأثير مع تأخير
        setTimeout(() => {
            card.classList.add('loaded');
        }, index * 100);
    });
}

// فلترة الخطوط
function filterFonts() {
    filteredFonts = allFonts.filter(font => {
        // فلتر البحث
        if (currentFilters.search) {
            const query = currentFilters.search.toLowerCase();
            const matchesSearch = 
                font.name.toLowerCase().includes(query) ||
                font.name_ar.toLowerCase().includes(query) ||
                font.description.toLowerCase().includes(query) ||
                font.description_ar.toLowerCase().includes(query);
            
            if (!matchesSearch) return false;
        }
        
        // فلتر الفئة
        if (currentFilters.category !== 'all') {
            if (currentFilters.category === 'free' && !font.is_free) return false;
            if (currentFilters.category === 'arabic' && 
                font.category !== 'arabic' && font.category !== 'both') return false;
            if (currentFilters.category === 'english' && 
                font.category !== 'english' && font.category !== 'both') return false;
        }
        
        // فلتر السعر
        if (currentFilters.priceRange !== 'all') {
            if (currentFilters.priceRange === 'free' && !font.is_free) return false;
            if (currentFilters.priceRange === 'under10' && (font.is_free || font.price >= 10)) return false;
            if (currentFilters.priceRange === 'under25' && (font.is_free || font.price >= 25)) return false;
            if (currentFilters.priceRange === 'over25' && (font.is_free || font.price < 25)) return false;
        }
        
        return true;
    });
    
    // ترتيب النتائج
    sortFonts();
    
    // عرض النتائج
    displayFonts();
    updateResultsCounter();
}

// ترتيب الخطوط
function sortFonts() {
    filteredFonts.sort((a, b) => {
        switch (currentFilters.sortBy) {
            case 'name':
                return a.name.localeCompare(b.name);
            case 'price':
                return a.price - b.price;
            case 'downloads':
                return b.download_count - a.download_count;
            case 'newest':
            default:
                return new Date(b.created_at) - new Date(a.created_at);
        }
    });
}

// تحديث عداد النتائج
function updateResultsCounter() {
    const counter = document.getElementById('results-counter');
    const total = filteredFonts.length;
    const searchText = currentFilters.search ? ` لكلمة "${currentFilters.search}"` : '';
    
    counter.innerHTML = `<p>تم العثور على ${total} خط${searchText}</p>`;
}

// إعادة تعيين الفلاتر
function resetFilters() {
    // إعادة تعيين القيم
    currentFilters = {
        search: '',
        category: 'all',
        priceRange: 'all',
        sortBy: 'newest'
    };
    
    // إعادة تعيين واجهة المستخدم
    document.getElementById('search-input').value = '';
    document.getElementById('price-filter').value = 'all';
    document.getElementById('sort-filter').value = 'newest';
    
    // إعادة تعيين أزرار الفئة
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelector('.filter-btn[data-filter="all"]').classList.add('active');
    
    updateClearButton();
    filterFonts();
}

// فتح مودال الخط
async function openFontModal(fontId) {
    const font = allFonts.find(f => f.id === fontId);
    if (!font) return;
    
    // تعبئة بيانات المودال
    document.getElementById('modal-title').textContent = font.name;
    document.getElementById('modal-downloads').textContent = font.download_count;
    
    // عرض الصور
    const imagesContainer = document.getElementById('modal-images');
    imagesContainer.innerHTML = font.preview_images.map(img => 
        `<img src="${img}" alt="${font.name}" onclick="viewImageFullscreen('${img}')">`
    ).join('');
    
    // تحديث زر التحميل
    const downloadBtn = document.getElementById('download-btn');
    const downloadText = document.getElementById('download-text');
    
    if (font.is_free) {
        downloadText.textContent = 'تحميل مجاني';
        downloadBtn.onclick = () => downloadFont(fontId);
    } else {
        downloadText.textContent = `شراء بـ $${font.price}`;
        downloadBtn.onclick = () => purchaseFont(fontId);
    }
    
    // إعادة تعيين معاينة النص
    const previewText = document.getElementById('preview-text');
    const livePreview = document.getElementById('live-preview');
    
    previewText.value = 'نص تجريبي للخط العربي ABC 123';
    livePreview.textContent = previewText.value;
    livePreview.style.fontFamily = font.name;
    livePreview.style.fontSize = '48px';
    
    // إظهار المودال
    const modal = document.getElementById('font-modal');
    modal.classList.add('show');
    
    // منع التمرير في الخلفية
    document.body.style.overflow = 'hidden';
}

// إغلاق المودال
function closeModal() {
    const modal = document.getElementById('font-modal');
    modal.classList.remove('show');
    
    // استعادة التمرير
    document.body.style.overflow = '';
}

// تحديث معاينة النص المباشرة
function updateLivePreview() {
    const text = document.getElementById('preview-text').value;
    const preview = document.getElementById('live-preview');
    preview.textContent = text || 'أدخل نصاً هنا';
}

// تحديث حجم الخط
function updateFontSize() {
    const size = document.getElementById('font-size-slider').value;
    const preview = document.getElementById('live-preview');
    const display = document.getElementById('font-size-display');
    
    preview.style.fontSize = size + 'px';
    display.textContent = size + 'px';
}

// تحميل خط مجاني
async function downloadFont(fontId) {
    try {
        showToast('info', 'جاري التحميل...', 'يرجى الانتظار');
        
        const response = await fetch(`${API_URL}?action=download_font&id=${fontId}`);
        const data = await response.json();
        
        if (data.success) {
            // فتح رابط التحميل
            window.open(data.download_url, '_blank');
            
            showToast('success', 'نجح!', 'تم بدء التحميل');
            closeModal();
            
            // تحديث عدد التحميلات
            const font = allFonts.find(f => f.id === fontId);
            if (font) {
                font.download_count++;
                updateResultsCounter();
            }
        } else {
            throw new Error(data.message || 'فشل في تحميل الخط');
        }
    } catch (error) {
        console.error('Download error:', error);
        showToast('error', 'خطأ', 'فشل في تحميل الخط');
    }
}

// شراء خط
async function purchaseFont(fontId) {
    if (!currentUser) {
        showToast('info', 'تسجيل الدخول مطلوب', 'يرجى تسجيل الدخول أولاً');
        return;
    }
    
    const font = allFonts.find(f => f.id === fontId);
    if (!font) return;
    
    // هنا يمكنك إضافة منطق الدفع
    showToast('info', 'قريباً', 'نظام الدفع قيد التطوير');
}

// عرض الصورة بالحجم الكامل
function viewImageFullscreen(imageSrc) {
    // إنشاء مودال عرض الصورة
    const modal = document.createElement('div');
    modal.className = 'image-modal';
    modal.innerHTML = `
        <div class="image-modal-content">
            <img src="${imageSrc}" alt="معاينة الصورة">
            <button class="image-close" onclick="this.parentElement.parentElement.remove(); document.body.style.overflow='';">
                <i data-lucide="x"></i>
            </button>
        </div>
    `;
    
    modal.onclick = function(e) {
        if (e.target === this) {
            this.remove();
            document.body.style.overflow = '';
        }
    };
    
    document.body.appendChild(modal);
    document.body.style.overflow = 'hidden';
    initializeIcons();
}

// إظهار/إخفاء مؤشر التحميل
function showLoading(show) {
    const grid = document.getElementById('fonts-grid');
    
    if (show) {
        grid.innerHTML = `
            <div class="loading-spinner">
                <div class="spinner"></div>
            </div>
        `;
    }
}

// إنشاء الجسيمات العائمة
function createFloatingParticles() {
    const particlesContainer = document.querySelector('.floating-particles');
    
    // إنشاء جسيمات إضافية
    for (let i = 0; i < 15; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        particle.style.cssText = `
            position: absolute;
            width: ${Math.random() * 4 + 2}px;
            height: ${Math.random() * 4 + 2}px;
            background: rgba(255, 255, 255, ${Math.random() * 0.3 + 0.1});
            border-radius: 50%;
            left: ${Math.random() * 100}%;
            top: 100%;
            animation: particle-float ${Math.random() * 10 + 8}s infinite linear;
            animation-delay: ${Math.random() * 5}s;
        `;
        
        particlesContainer.appendChild(particle);
    }
}

// نظام التنبيهات
function showToast(type, title, message, duration = 5000) {
    const container = document.getElementById('toast-container');
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const iconMap = {
        success: 'check-circle',
        error: 'alert-circle',
        info: 'info'
    };
    
    toast.innerHTML = `
        <div class="toast-icon">
            <i data-lucide="${iconMap[type]}"></i>
        </div>
        <div class="toast-content">
            <div class="toast-title">${title}</div>
            <div class="toast-message">${message}</div>
        </div>
        <button class="toast-close" onclick="this.parentElement.remove()">
            <i data-lucide="x"></i>
        </button>
    `;
    
    container.appendChild(toast);
    
    // تهيئة الأيقونات
    initializeIcons();
    
    // إزالة التنبيه تلقائياً
    setTimeout(() => {
        if (toast.parentElement) {
            toast.remove();
        }
    }, duration);
}

// تحسين الأداء مع Intersection Observer
const observerOptions = {
    threshold: 0.1,
    rootMargin: '50px 0px'
};

const cardObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('loaded');
            cardObserver.unobserve(entry.target);
        }
    });
}, observerOptions);

// مراقبة البطاقات الجديدة
function observeCards() {
    document.querySelectorAll('.font-card:not(.loaded)').forEach(card => {
        cardObserver.observe(card);
    });
}