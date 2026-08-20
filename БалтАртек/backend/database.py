import sqlite3
import json
from datetime import datetime

DB_PATH = 'database.db'

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    cursor = conn.cursor()
    
    # Таблица пользователей
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            phone TEXT,
            password TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # Таблица обращений
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS appeals (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            category TEXT NOT NULL,
            title TEXT NOT NULL,
            description TEXT NOT NULL,
            address TEXT,
            lat REAL,
            lng REAL,
            priority TEXT DEFAULT 'medium',
            status TEXT DEFAULT 'pending',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
    ''')
    
    # Таблица оценок
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS ratings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            appeal_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            rating INTEGER NOT NULL,
            comment TEXT,
            status TEXT DEFAULT 'accepted',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (appeal_id) REFERENCES appeals(id) ON DELETE CASCADE,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
    ''')
    
    conn.commit()
    conn.close()
    print('✅ База данных инициализирована')

# ========================================
# ФУНКЦИИ ДЛЯ РАБОТЫ С БД
# ========================================

# ---- ПОЛЬЗОВАТЕЛИ ----
def get_users():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('SELECT id, name, email, phone, created_at FROM users')
    users = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return users

def get_user_by_id(user_id):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('SELECT id, name, email, phone, created_at FROM users WHERE id = ?', (user_id,))
    row = cursor.fetchone()
    user = dict(row) if row else None
    conn.close()
    return user

def get_user_by_login(login):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM users WHERE email = ? OR phone = ?', (login, login))
    row = cursor.fetchone()
    user = dict(row) if row else None
    conn.close()
    return user

def create_user(name, email, phone, password):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(
        'INSERT INTO users (name, email, phone, password) VALUES (?, ?, ?, ?)',
        (name, email, phone, password)
    )
    conn.commit()
    user_id = cursor.lastrowid
    conn.close()
    return get_user_by_id(user_id)

# ---- ОБРАЩЕНИЯ ----
def get_appeals(category=None):
    conn = get_db()
    cursor = conn.cursor()
    if category and category != 'all':
        cursor.execute('''
            SELECT a.*, u.name as author_name 
            FROM appeals a
            JOIN users u ON a.user_id = u.id
            WHERE a.category = ?
            ORDER BY a.created_at DESC
        ''', (category,))
    else:
        cursor.execute('''
            SELECT a.*, u.name as author_name 
            FROM appeals a
            JOIN users u ON a.user_id = u.id
            ORDER BY a.created_at DESC
        ''')
    appeals = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return appeals

def create_appeal(data):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('''
        INSERT INTO appeals (user_id, category, title, description, address, lat, lng, priority)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ''', (
        data['user_id'],
        data['category'],
        data['title'],
        data['description'],
        data.get('address', ''),
        data.get('lat'),
        data.get('lng'),
        data.get('priority', 'medium')
    ))
    conn.commit()
    appeal_id = cursor.lastrowid
    conn.close()
    
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('''
        SELECT a.*, u.name as author_name 
        FROM appeals a
        JOIN users u ON a.user_id = u.id
        WHERE a.id = ?
    ''', (appeal_id,))
    row = cursor.fetchone()
    appeal = dict(row) if row else None
    conn.close()
    return appeal

# ---- ОЦЕНКИ ----
def create_rating(data):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('''
        INSERT INTO ratings (appeal_id, user_id, rating, comment, status)
        VALUES (?, ?, ?, ?, ?)
    ''', (
        data['appeal_id'],
        data['user_id'],
        data['rating'],
        data.get('comment', ''),
        data.get('status', 'accepted')
    ))
    conn.commit()
    rating_id = cursor.lastrowid
    conn.close()
    return rating_id

# ---- ТЕСТОВЫЕ ДАННЫЕ ----
def seed_test_data():
    init_db()
    
    # Проверяем, есть ли уже данные
    if get_users():
        return {'success': False, 'message': 'В базе уже есть данные'}
    
    # Создаём пользователей
    user1 = create_user('Иван Иванов', 'ivan@mail.ru', '+79991234567', '123456')
    user2 = create_user('Мария Петрова', 'maria@mail.ru', '+79997654321', '123456')
    
    # Создаём обращения
    create_appeal({
        'user_id': user1['id'],
        'category': 'roads',
        'title': 'Яма на перекрёстке',
        'description': 'Огромная яма на перекрёстке улиц Ленина и Советской. Машины повреждают подвеску.',
        'address': 'ул. Ленина, д. 10',
        'lat': 55.7558,
        'lng': 37.6173,
        'priority': 'high'
    })
    
    create_appeal({
        'user_id': user1['id'],
        'category': 'yard',
        'title': 'Сломаны качели во дворе',
        'description': 'На детской площадке сломаны качели, дети не могут играть.',
        'address': 'ул. Пушкина, д. 5',
        'lat': 55.7580,
        'lng': 37.6200,
        'priority': 'medium'
    })
    
    create_appeal({
        'user_id': user2['id'],
        'category': 'housing',
        'title': 'Холодные батареи в подъезде',
        'description': 'В подъезде дома №15 батареи еле тёплые. Пенсионеры мёрзнут.',
        'address': 'ул. Гагарина, д. 15',
        'lat': 55.7520,
        'lng': 37.6100,
        'priority': 'high'
    })
    
    create_rating({
        'appeal_id': 1,
        'user_id': user2['id'],
        'rating': 4,
        'comment': 'Хорошо, что заметили!',
        'status': 'accepted'
    })
    
    return {'success': True, 'message': 'Тестовые данные загружены!'}

if __name__ == '__main__':
    init_db()
    print('✅ База данных готова к работе')