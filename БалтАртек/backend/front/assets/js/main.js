document.addEventListener('DOMContentLoaded', function() {
    const consultModal = document.getElementById('consult-modal');
    if (consultModal) {
        const closeBtn = consultModal.querySelector('.modal-close');

        setTimeout(function() {
            consultModal.setAttribute('aria-hidden', 'false');
        }, 500);

        if (closeBtn) {
            closeBtn.addEventListener('click', function() {
                consultModal.setAttribute('aria-hidden', 'true');
            });
        }

        consultModal.addEventListener('click', function(e) {
            if (e.target === consultModal) {
                consultModal.setAttribute('aria-hidden', 'true');
            }
        });

        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape' && consultModal.getAttribute('aria-hidden') === 'false') {
                consultModal.setAttribute('aria-hidden', 'true');
            }
        });
    }

    const header = document.querySelector('.site-header');
    if (header) {
        window.addEventListener('scroll', function() {
            if (window.scrollY > 50) {
                header.classList.add('scrolled');
            } else {
                header.classList.remove('scrolled');
            }
        });
    }

    console.log('🚀 ГосИнициатива загружена');
});