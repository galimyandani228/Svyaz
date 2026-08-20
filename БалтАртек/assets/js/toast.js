// ========================================
// 🎯 TOAST УВЕДОМЛЕНИЯ (ГЛОБАЛЬНЫЕ)
// ========================================

let toastTimer = null;

// Создаём HTML для уведомления (если его нет)
function createToastContainer() {
    if (document.getElementById('toastNotification')) return;

    const toastHTML = `
        <div class="toast-notification" id="toastNotification">
            <div class="toast-icon" id="toastIcon">
                <i class="fas fa-check-circle"></i>
            </div>
            <div class="toast-content">
                <div class="toast-title" id="toastTitle">Успешно!</div>
                <div class="toast-message" id="toastMessage">Действие выполнено</div>
            </div>
            <button class="toast-close" onclick="closeToast()">&times;</button>
        </div>
    `;
    
    const container = document.createElement('div');
    container.innerHTML = toastHTML;
    document.body.appendChild(container.firstElementChild);

    // Добавляем стили, если их нет
    if (!document.getElementById('toastStyles')) {
        const style = document.createElement('style');
        style.id = 'toastStyles';
        style.textContent = `
            .toast-notification {
                position: fixed;
                top: 90px;
                right: 30px;
                z-index: 99999;
                background: var(--bg-card, #ffffff);
                backdrop-filter: blur(20px);
                border: 1px solid var(--border-color, rgba(0,0,0,0.08));
                border-radius: var(--radius-lg, 16px);
                padding: 18px 24px;
                min-width: 320px;
                max-width: 450px;
                display: flex;
                align-items: center;
                gap: 16px;
                box-shadow: var(--shadow-xl, 0 20px 60px rgba(0,0,0,0.15));
                transform: translateX(120%);
                opacity: 0;
                transition: all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
                pointer-events: none;
            }
            .toast-notification.show {
                transform: translateX(0);
                opacity: 1;
                pointer-events: all;
            }
            .toast-notification .toast-icon {
                width: 44px;
                height: 44px;
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 1.4rem;
                flex-shrink: 0;
            }
            .toast-notification .toast-icon.success { background: rgba(34,197,94,0.12); color: #22c55e; }
            .toast-notification .toast-icon.error { background: rgba(239,68,68,0.12); color: #ef4444; }
            .toast-notification .toast-icon.warning { background: rgba(245,158,11,0.12); color: #f59e0b; }
            .toast-notification .toast-icon.info { background: rgba(59,130,246,0.12); color: #3b82f6; }
            .toast-notification .toast-content { flex: 1; }
            .toast-notification .toast-title { font-weight: 700; font-size: 1rem; color: var(--text-primary, #0f172a); font-family: var(--font-base, sans-serif); }
            .toast-notification .toast-message { font-size: 0.9rem; color: var(--text-muted, #64748b); font-family: var(--font-base, sans-serif); margin-top: 2px; line-height: 1.4; }
            .toast-notification .toast-close {
                background: none;
                border: none;
                color: var(--text-muted, #64748b);
                font-size: 1.4rem;
                cursor: pointer;
                padding: 4px 8px;
                border-radius: var(--radius-sm, 8px);
                transition: all 0.3s ease;
                font-family: var(--font-base, sans-serif);
            }
            .toast-notification .toast-close:hover { background: rgba(0,0,0,0.05); color: var(--text-primary, #0f172a); }
            .toast-notification .toast-close:active { transform: scale(0.9); }
            @media (max-width: 768px) {
                .toast-notification {
                    top: 80px;
                    right: 16px;
                    left: 16px;
                    min-width: unset;
                    max-width: unset;
                    padding: 14px 18px;
                }
            }
        `;
        document.head.appendChild(style);
    }
}

window.showToast = function(title, message, type = 'success') {
    createToastContainer();

    const toast = document.getElementById('toastNotification');
    const icon = document.getElementById('toastIcon');
    const titleEl = document.getElementById('toastTitle');
    const messageEl = document.getElementById('toastMessage');

    if (toastTimer) {
        clearTimeout(toastTimer);
        toastTimer = null;
    }

    icon.className = 'toast-icon';

    const icons = {
        success: { class: 'success', icon: 'fa-check-circle' },
        error: { class: 'error', icon: 'fa-times-circle' },
        warning: { class: 'warning', icon: 'fa-exclamation-triangle' },
        info: { class: 'info', icon: 'fa-info-circle' }
    };

    const config = icons[type] || icons.success;
    icon.classList.add(config.class);
    icon.innerHTML = `<i class="fas ${config.icon}"></i>`;

    titleEl.textContent = title;
    messageEl.textContent = message;

    toast.classList.add('show');

    toastTimer = setTimeout(() => {
        closeToast();
    }, 4000);
};

window.closeToast = function() {
    const toast = document.getElementById('toastNotification');
    if (toast) {
        toast.classList.remove('show');
    }
    if (toastTimer) {
        clearTimeout(toastTimer);
        toastTimer = null;
    }
};