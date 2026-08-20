document.addEventListener('DOMContentLoaded', function() {
    const container = document.getElementById('stars-container');
    const rejectReason = document.getElementById('reject-reason');
    const acceptBtn = document.getElementById('accept-btn');
    const rejectBtn = document.getElementById('reject-btn');
    
    let currentRating = 0;

    if (!container) return;

    // Генерируем 5 звездочек
    for (let i = 1; i <= 5; i++) {
        const star = document.createElement('span');
        star.innerHTML = '★';
        star.dataset.value = i;
        star.classList.add('star-empty');
        
        // Подсветка при наведении
        star.onmouseover = function() {
            highlightStars(i);
        };
        
        // Выбор оценки по клику
        star.onclick = function() {
            selectRating(i);
        };
        
        container.appendChild(star);
    }

    // Функция подсветки звезд
    function highlightStars(count) {
        const stars = container.querySelectorAll('span');
        stars.forEach((s, idx) => {
            if (idx < count) {
                s.classList.add('star-filled');
                s.classList.remove('star-empty');
            } else {
                s.classList.remove('star-filled');
                s.classList.add('star-empty');
            }
        });
    }

    // Фиксация выбранной оценки
    function selectRating(value) {
        currentRating = value;
        highlightStars(value);
        console.log('Итоговая оценка ответа:', value);
    }

    // Сброс выделения, если убрали мышь без клика
    container.addEventListener('mouseout', function() {
        highlightStars(currentRating > 0 ? currentRating : 0);
    });

    // --- Обработка кнопки "Принять" ---
    if (acceptBtn) {
        acceptBtn.addEventListener('click', function() {
            if (currentRating === 0) {
                alert('Пожалуйста, оцените ответ перед тем как его принять.');
                return;
            }
            
            const payload = { 
                rating: currentRating, 
                status: 'accepted' 
            };
            console.log('Решение ПРИНЯТО. Данные уходят на сервер:', payload);
            alert('Спасибо! Ваше решение принято. Оценка учтена.');
            
            // ПЕРЕАДРЕСАЦИЯ НА ГЛАВНУЮ
            window.location.href = 'index.html';
        });
    }

    // --- Обработка кнопки "Отклонить" ---
    if (rejectBtn) {
        rejectBtn.addEventListener('click', function() {
            if (currentRating === 0) {
                alert('Поставьте оценку, прежде чем отклонять.');
                return;
            }
            
            const reason = rejectReason.value.trim();
            if (!reason) {
                alert('Укажите причину отклонения. Что именно нужно исправить?');
                return;
            }

            const payload = { 
                rating: currentRating, 
                status: 'rejected', 
                comment: reason 
            };
            console.log('Решение ОТКЛОНЕНО. Причина возврата:', payload);
            alert('Ответ возвращен исполнителю на доработку с вашей пометкой.');
            
            // ПЕРЕАДРЕСАЦИЯ НА ГЛАВНУЮ
            window.location.href = 'index.html';
        });
    }

    // Показываем поле для причины при клике на "Отклонить"
    if (rejectBtn && rejectReason) {
        rejectBtn.addEventListener('mouseenter', function() {
            rejectReason.style.display = 'block';
        });
    }
});