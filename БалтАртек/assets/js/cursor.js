// ========================================
// 🟢 ПРОСТОЙ ЗЕЛЁНЫЙ КУРСОР
// ========================================

document.addEventListener('DOMContentLoaded', function() {
    // Проверяем, не мобильное ли устройство
    if (window.innerWidth <= 1024) return;

    // ========================================
    // СОЗДАЁМ КУРСОР
    // ========================================
    
    const cursor = document.createElement('div');
    cursor.className = 'custom-cursor';
    document.body.appendChild(cursor);

    // ========================================
    // ПЕРЕМЕННЫЕ
    // ========================================
    let mouseX = 0;
    let mouseY = 0;
    let cursorX = 0;
    let cursorY = 0;
    const speed = 0.2;

    // ========================================
    // СЛЕЖЕНИЕ ЗА КУРСОРОМ
    // ========================================
    document.addEventListener('mousemove', function(e) {
        mouseX = e.clientX;
        mouseY = e.clientY;
    });

    // ========================================
    // АНИМАЦИЯ (плавное следование)
    // ========================================
    function animateCursor() {
        cursorX += (mouseX - cursorX) * speed;
        cursorY += (mouseY - cursorY) * speed;
        cursor.style.left = cursorX + 'px';
        cursor.style.top = cursorY + 'px';
        requestAnimationFrame(animateCursor);
    }

    animateCursor();

    // ========================================
    // ОПРЕДЕЛЕНИЕ ТИПА ЭЛЕМЕНТА
    // ========================================
    function getElementType(el) {
        if (el.tagName === 'BUTTON') return 'hover';
        if (el.tagName === 'A') return 'link';
        if (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA') return 'input';
        if (el.classList.contains('category-card') || el.classList.contains('dashboard-card') || el.classList.contains('feature-card')) return 'card';
        if (el.closest('.btn, .btn-primary, .btn-outline, .btn-auth, .btn-login, .status-btn, .fixed-bottom-btn, .burger-btn, .chat-btn')) return 'hover';
        if (el.closest('.logo, .nav-menu a, .back-link')) return 'link';
        return null;
    }

    // ========================================
    // ОБНОВЛЕНИЕ КУРСОРА
    // ========================================
    function updateCursor(el, isEnter) {
        const type = getElementType(el);
        
        cursor.classList.remove('hover', 'link', 'input', 'card', 'click');

        if (!isEnter) return;

        if (type) {
            cursor.classList.add(type);
        }
    }

    // ========================================
    // ОБРАБОТЧИКИ НА ВСЕ ЭЛЕМЕНТЫ
    // ========================================
    const interactiveElements = document.querySelectorAll(
        'a, button, input, select, textarea, .clickable, ' +
        '.btn, .btn-primary, .btn-outline, .btn-auth, .btn-login, ' +
        '.status-btn, .category-card, .dashboard-card, .feature-card, ' +
        '.fixed-bottom-btn, .burger-btn, .chat-btn, .user-panel .user-name, ' +
        '.logo, .nav-menu a, .back-link, .modal-close, .close-modal, ' +
        '#submit-appeal-btn, .submit-btn, .auth-tab, .esia-btn, ' +
        '.auth-form button, .login-btn, .register-link a'
    );

    interactiveElements.forEach(el => {
        el.addEventListener('mouseenter', function() {
            updateCursor(this, true);
        });

        el.addEventListener('mouseleave', function() {
            updateCursor(this, false);
        });

        el.addEventListener('mousedown', function() {
            cursor.classList.add('click');
        });

        el.addEventListener('mouseup', function() {
            cursor.classList.remove('click');
        });
    });

    // ========================================
    // ДИНАМИЧЕСКОЕ ДОБАВЛЕНИЕ ЭЛЕМЕНТОВ
    // ========================================
    const observer = new MutationObserver(function(mutations) {
        mutations.forEach(function(mutation) {
            mutation.addedNodes.forEach(function(node) {
                if (node.nodeType === 1) {
                    const elements = node.querySelectorAll ? node.querySelectorAll(
                        'a, button, input, select, textarea, .clickable, ' +
                        '.btn, .btn-primary, .btn-outline, .btn-auth, .btn-login, ' +
                        '.status-btn, .category-card, .dashboard-card, .feature-card, ' +
                        '.fixed-bottom-btn, .burger-btn, .chat-btn, .user-panel .user-name, ' +
                        '.logo, .nav-menu a, .back-link'
                    ) : [];
                    
                    elements.forEach(el => {
                        el.addEventListener('mouseenter', function() {
                            updateCursor(this, true);
                        });
                        el.addEventListener('mouseleave', function() {
                            updateCursor(this, false);
                        });
                        el.addEventListener('mousedown', function() {
                            cursor.classList.add('click');
                        });
                        el.addEventListener('mouseup', function() {
                            cursor.classList.remove('click');
                        });
                    });
                }
            });
        });
    });

    observer.observe(document.body, {
        childList: true,
        subtree: true
    });

    console.log('🟢 Простой зелёный курсор активирован!');
});
// ========================================
// 🪄 КАСТОМНЫЙ КУРСОР
// ========================================

document.addEventListener('DOMContentLoaded', function() {
    if (window.innerWidth <= 1024) return;

    const cursor = document.createElement('div');
    cursor.className = 'custom-cursor';
    document.body.appendChild(cursor);

    let mouseX = 0, mouseY = 0;
    let cursorX = 0, cursorY = 0;
    const speed = 0.2;

    document.addEventListener('mousemove', function(e) {
        mouseX = e.clientX;
        mouseY = e.clientY;
    });

    function animateCursor() {
        cursorX += (mouseX - cursorX) * speed;
        cursorY += (mouseY - cursorY) * speed;
        cursor.style.left = cursorX + 'px';
        cursor.style.top = cursorY + 'px';
        requestAnimationFrame(animateCursor);
    }

    animateCursor();

    // === ВСЕ ИНТЕРАКТИВНЫЕ ЭЛЕМЕНТЫ ===
    const elements = document.querySelectorAll(
        'a, button, input, select, textarea, .clickable, ' +
        '.btn, .btn-primary, .btn-outline, .btn-auth, .btn-login, ' +
        '.status-btn, .category-card, .dashboard-card, .feature-card, ' +
        '.fixed-bottom-btn, .burger-btn, .chat-btn, .user-panel .user-name, ' +
        '.logo, .nav-menu a, .back-link, .modal-close, .close-modal, ' +
        '.template-card, .btn-pdf, .template-card *'
    );

    elements.forEach(el => {
        el.addEventListener('mouseenter', function() {
            cursor.classList.add('hover');
        });
        el.addEventListener('mouseleave', function() {
            cursor.classList.remove('hover');
        });
        el.addEventListener('mousedown', function() {
            cursor.classList.add('click');
        });
        el.addEventListener('mouseup', function() {
            cursor.classList.remove('click');
        });
    });

    console.log('🪄 Кастомный курсор активирован!');
});