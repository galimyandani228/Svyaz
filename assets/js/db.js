// ========================================
// 📦 БАЗА ДАННЫХ (LocalStorage)
// ========================================

const DB = {
    // =========================================
    // ПОЛЬЗОВАТЕЛИ
    // =========================================
    getUsers() {
        return JSON.parse(localStorage.getItem('db_users') || '[]');
    },

    getUserById(id) {
        const users = this.getUsers();
        return users.find(u => u.id === id);
    },

    findUserByLogin(login) {
        const users = this.getUsers();
        return users.find(u => u.email === login);
    },

    saveUser(userData) {
        const users = this.getUsers();
        const newUser = {
            id: Date.now(),
            name: userData.name,
            email: userData.email,
            phone: userData.phone || '',
            password: userData.password,
            created_at: new Date().toISOString()
        };
        users.push(newUser);
        localStorage.setItem('db_users', JSON.stringify(users));
        return newUser;
    },

    updateUser(id, data) {
        const users = this.getUsers();
        const index = users.findIndex(u => u.id === id);
        if (index === -1) return null;
        users[index] = { ...users[index], ...data };
        localStorage.setItem('db_users', JSON.stringify(users));
        return users[index];
    },

    deleteUser(id) {
        let users = this.getUsers();
        users = users.filter(u => u.id !== id);
        localStorage.setItem('db_users', JSON.stringify(users));
        return true;
    },

    // =========================================
    // ОБРАЩЕНИЯ (ПРЕДЛОЖЕНИЯ)
    // =========================================
    getAppeals() {
        return JSON.parse(localStorage.getItem('db_appeals') || '[]');
    },

    getAppealById(id) {
        const appeals = this.getAppeals();
        return appeals.find(a => a.id === id);
    },

    getAppealsByCategory(category) {
        const appeals = this.getAppeals();
        if (category && category !== 'all') {
            return appeals.filter(a => a.category === category);
        }
        return appeals;
    },

    getAppealsByUser(userId) {
        const appeals = this.getAppeals();
        return appeals.filter(a => a.user_id === userId);
    },

    saveAppeal(data) {
        const appeals = this.getAppeals();
        const newAppeal = {
            id: Date.now(),
            user_id: data.user_id,
            category: data.category,
            title: data.title,
            description: data.description,
            address: data.address || '',
            lat: data.lat || null,
            lng: data.lng || null,
            priority: data.priority || 'medium',
            status: data.status || 'pending',
            created_at: new Date().toISOString()
        };
        appeals.push(newAppeal);
        localStorage.setItem('db_appeals', JSON.stringify(appeals));
        return newAppeal;
    },

    updateAppealStatus(id, status) {
        const appeals = this.getAppeals();
        const index = appeals.findIndex(a => a.id === id);
        if (index === -1) return null;
        appeals[index].status = status;
        localStorage.setItem('db_appeals', JSON.stringify(appeals));
        return appeals[index];
    },

    deleteAppeal(id) {
        let appeals = this.getAppeals();
        appeals = appeals.filter(a => a.id !== id);
        localStorage.setItem('db_appeals', JSON.stringify(appeals));
        return true;
    },

    // =========================================
    // ОЦЕНКИ (РЕЙТИНГИ)
    // =========================================
    getRatings() {
        return JSON.parse(localStorage.getItem('db_ratings') || '[]');
    },

    getRatingsByAppeal(appealId) {
        const ratings = this.getRatings();
        return ratings.filter(r => r.appeal_id === appealId);
    },

    getRatingByUserAndAppeal(userId, appealId) {
        const ratings = this.getRatings();
        return ratings.find(r => r.user_id === userId && r.appeal_id === appealId);
    },

    saveRating(data) {
        const ratings = this.getRatings();
        const newRating = {
            id: Date.now(),
            appeal_id: data.appeal_id,
            user_id: data.user_id,
            rating: data.rating,
            comment: data.comment || '',
            status: data.status || 'accepted',
            created_at: new Date().toISOString()
        };
        ratings.push(newRating);
        localStorage.setItem('db_ratings', JSON.stringify(ratings));
        return newRating;
    },

    updateRating(id, data) {
        const ratings = this.getRatings();
        const index = ratings.findIndex(r => r.id === id);
        if (index === -1) return null;
        ratings[index] = { ...ratings[index], ...data };
        localStorage.setItem('db_ratings', JSON.stringify(ratings));
        return ratings[index];
    },

    // =========================================
    // ПОЛУЧИТЬ ОБРАЩЕНИЯ С ИМЕНАМИ АВТОРОВ
    // =========================================
    getAppealsWithAuthors(category) {
        const appeals = this.getAppealsByCategory(category);
        const users = this.getUsers();
        return appeals.map(appeal => {
            const user = users.find(u => u.id === appeal.user_id);
            return {
                ...appeal,
                author_name: user ? user.name : 'Неизвестный'
            };
        });
    },

    // =========================================
    // СТАТИСТИКА
    // =========================================
    getStats() {
        const users = this.getUsers();
        const appeals = this.getAppeals();
        const ratings = this.getRatings();
        return {
            total_users: users.length,
            total_appeals: appeals.length,
            total_ratings: ratings.length,
            pending_appeals: appeals.filter(a => a.status === 'pending').length,
            resolved_appeals: appeals.filter(a => a.status === 'resolved').length
        };
    },

    // =========================================
    // ОЧИСТКА ВСЕХ ДАННЫХ
    // =========================================
    clearAll() {
        localStorage.removeItem('db_users');
        localStorage.removeItem('db_appeals');
        localStorage.removeItem('db_ratings');
        return true;
    },

    // =========================================
    // ТЕСТОВЫЕ ДАННЫЕ
    // =========================================
    seedTestData() {
        this.clearAll();

        const user1 = this.saveUser({
            name: 'Иван Иванов',
            email: 'ivan@mail.ru',
            phone: '',
            password: '123456'
        });

        const user2 = this.saveUser({
            name: 'Мария Петрова',
            email: 'maria@mail.ru',
            phone: '',
            password: '123456'
        });

        this.saveAppeal({
            user_id: user1.id,
            category: 'roads',
            title: 'Яма на перекрёстке',
            description: 'Огромная яма на перекрёстке улиц Ленина и Советской. Машины повреждают подвеску.',
            address: 'ул. Ленина, д. 10',
            lat: 55.7558,
            lng: 37.6173,
            priority: 'high'
        });

        this.saveAppeal({
            user_id: user1.id,
            category: 'yard',
            title: 'Сломаны качели во дворе',
            description: 'На детской площадке сломаны качели, дети не могут играть.',
            address: 'ул. Пушкина, д. 5',
            lat: 55.7580,
            lng: 37.6200,
            priority: 'medium'
        });

        this.saveAppeal({
            user_id: user2.id,
            category: 'housing',
            title: 'Холодные батареи в подъезде',
            description: 'В подъезде дома №15 батареи еле тёплые. Пенсионеры мёрзнут.',
            address: 'ул. Гагарина, д. 15',
            lat: 55.7520,
            lng: 37.6100,
            priority: 'high'
        });

        this.saveAppeal({
            user_id: user2.id,
            category: 'environment',
            title: 'Нет урн в парке',
            description: 'В парке Победы нет урн для мусора. Везде валяется мусор.',
            address: 'парк Победы',
            lat: 55.7600,
            lng: 37.6300,
            priority: 'medium'
        });

        this.saveRating({
            appeal_id: 1,
            user_id: user2.id,
            rating: 4,
            comment: 'Хорошо, что заметили!',
            status: 'accepted'
        });

        return { success: true, message: 'Тестовые данные загружены!' };
    }
};

// ========================================
// ГЛОБАЛЬНЫЕ ФУНКЦИИ
// ========================================

// ===== РЕГИСТРАЦИЯ (БЕЗ ТЕЛЕФОНА) =====
window.registerUser = function(name, email, password) {
    // Все проверки на фронтенде уже есть, но дублируем для безопасности
    if (!name || !email || !password) {
        return { success: false, message: 'Заполните все поля' };
    }
    if (name.length < 2) {
        return { success: false, message: 'Имя должно быть минимум 2 символа' };
    }
    if (!email.includes('@')) {
        return { success: false, message: 'Введите корректный email' };
    }
    if (password.length < 6) {
        return { success: false, message: 'Пароль должен быть не менее 6 символов' };
    }
    if (password.includes(' ')) {
        return { success: false, message: 'Пароль не должен содержать пробелы' };
    }

    const users = DB.getUsers();
    const existing = users.find(u => u.email === email);
    if (existing) {
        return { success: false, message: 'Пользователь с таким email уже существует' };
    }

    const user = DB.saveUser({ name, email, phone: '', password });
    const { password: _, ...safeUser } = user;
    return { success: true, message: 'Регистрация успешна!', user: safeUser };
};

// ===== ВХОД — РЕАЛЬНАЯ ПРОВЕРКА =====
window.loginUser = function(login, password) {
    if (!login || !password) {
        return { success: false, message: 'Заполните все поля' };
    }
    if (!login.includes('@')) {
        return { success: false, message: 'Введите корректный email' };
    }
    if (password.length < 6) {
        return { success: false, message: 'Пароль должен быть не менее 6 символов' };
    }

    const users = DB.getUsers();
    const user = users.find(u => u.email === login);

    if (!user) {
        return { success: false, message: 'Пользователь с таким email не найден' };
    }

    if (user.password !== password) {
        return { success: false, message: 'Неверный пароль' };
    }

    const { password: _, ...safeUser } = user;
    return { success: true, message: 'Вход выполнен!', user: safeUser };
};

// ===== ПОЛУЧИТЬ ВСЕ ОБРАЩЕНИЯ =====
window.getAppeals = function(category) {
    return DB.getAppealsWithAuthors(category);
};

// ===== ПОЛУЧИТЬ ОБРАЩЕНИЯ ПОЛЬЗОВАТЕЛЯ =====
window.getUserAppeals = function(userId) {
    const appeals = DB.getAppealsByUser(userId);
    const users = DB.getUsers();
    return appeals.map(appeal => {
        const user = users.find(u => u.id === appeal.user_id);
        return {
            ...appeal,
            author_name: user ? user.name : 'Неизвестный'
        };
    });
};

// ===== СОЗДАТЬ ОБРАЩЕНИЕ =====
window.createAppeal = function(data) {
    if (!data.user_id || !data.category || !data.title || !data.description) {
        return { success: false, message: 'Заполните все обязательные поля' };
    }
    const appeal = DB.saveAppeal(data);
    return { success: true, message: 'Обращение создано!', appeal };
};

// ===== ОЦЕНИТЬ ОБРАЩЕНИЕ =====
window.rateAppeal = function(appeal_id, user_id, rating, comment, status) {
    if (!appeal_id || !user_id || !rating) {
        return { success: false, message: 'Заполните все обязательные поля' };
    }

    const existing = DB.getRatingByUserAndAppeal(user_id, appeal_id);
    if (existing) {
        return { success: false, message: 'Вы уже оценили это обращение' };
    }

    const ratingData = DB.saveRating({
        appeal_id,
        user_id,
        rating,
        comment: comment || '',
        status: status || 'accepted'
    });

    return { success: true, message: 'Оценка сохранена!', rating: ratingData };
};

// ===== СТАТИСТИКА =====
window.getStats = function() {
    return DB.getStats();
};

// ===== ТЕСТОВЫЕ ДАННЫЕ =====
window.seedTestData = function() {
    return DB.seedTestData();
};

// ===== ОЧИСТИТЬ ВСЁ =====
window.clearAllData = function() {
    if (confirm('Вы уверены, что хотите удалить все данные?')) {
        DB.clearAll();
        return { success: true, message: 'Все данные удалены!' };
    }
    return { success: false, message: 'Отменено' };
};

console.log('📦 База данных LocalStorage загружена!');
console.log('📊 Статистика:', DB.getStats());