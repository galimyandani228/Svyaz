// Функция-заглушка для кнопки ЕСИА
function showEsiaMock() {
    alert('[Имитация ЕСИА] \n\nВход выполнен успешно! \nСистема подтянула ваши данные из профиля Госуслуг.');
    // ПЕРЕАДРЕСАЦИЯ В ЛИЧНЫЙ КАБИНЕТ (НЕ НА ГЛАВНУЮ)
    window.location.href = 'dashboard.html'; 
}

// Логика обычной формы входа
document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('login-form');
    
    if (loginForm) {
        loginForm.addEventListener('submit', function(e) {
            e.preventDefault();

            const login = this.login.value;
            const pass = this.password.value;

            if (!login || !pass) {
                alert('Заполните все поля');
                return;
            }

            alert(`[Заглушка сервера]\nЛогин "${login}" принят. Добро пожаловать.`);
            // ПЕРЕАДРЕСАЦИЯ В ЛИЧНЫЙ КАБИНЕТ (НЕ НА ГЛАВНУЮ)
            window.location.href = 'dashboard.html';
        });
    }
});

// Переключение между входом и регистрацией (если будут разные вкладки)
document.addEventListener('DOMContentLoaded', function() {
    const toggleLinks = document.querySelectorAll('.auth-toggle-link');
    toggleLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetForm = document.getElementById(this.dataset.target);
            
            if (targetForm) {
                document.querySelectorAll('.auth-form-group').forEach(f => f.classList.remove('active'));
                targetForm.classList.add('active');
            }
        });
    });
});