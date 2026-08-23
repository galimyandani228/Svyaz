let map;
let marker;

document.addEventListener('DOMContentLoaded', function() {
    
    const container = document.getElementById('map-container');
    if (!container) return;

    // Устанавливаем высоту
    container.style.height = '350px';

    // --- ИНИЦИАЛИЗАЦИЯ КАРТЫ ---
    map = L.map('map-container', {
        center: [55.7558, 37.6173],
        zoom: 12,
        attributionControl: false,
        zoomControl: false,
        boxZoom: false,
        doubleClickZoom: false
    });

    // Добавляем слой OpenStreetMap
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        tileSize: 256,
        minZoom: 2
    }).addTo(map);

    // Создаем маркер по центру
    marker = L.marker([55.7558, 37.6173], { draggable: true }).addTo(map);

    // Записываем координаты при загрузке
    updateCoordsInputs(marker.getLatLng());
    // Получаем адрес по координатам
    reverseGeocode(marker.getLatLng());

    // --- ЛОГИКА ВЗАИМОДЕЙСТВИЯ ---

    // Поиск адреса через Nominatim
    const addressInput = document.getElementById('address-input');
    if (addressInput) {
        addressInput.addEventListener('change', function() {
            geocodeAddress(this.value);
        });
        addressInput.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                geocodeAddress(this.value);
            }
        });
    }

    // Ставим точку по клику на карту
    map.on('click', function(e) {
        const clickedLatLng = e.latlng;
        if (marker) {
            marker.setLatLng(clickedLatLng);
        } else {
            marker = L.marker(clickedLatLng, { draggable: true }).addTo(map);
        }
        updateCoordsInputs(clickedLatLng);
        updateDisplayCoords(clickedLatLng);
        // ПОЛУЧАЕМ АДРЕС ПО КООРДИНАТАМ
        reverseGeocode(clickedLatLng);
    });

    // Обновляем координаты, если потащили метку
    marker.on('dragend', function(e) {
        const position = e.target.getLatLng();
        updateCoordsInputs(position);
        updateDisplayCoords(position);
        // ПОЛУЧАЕМ АДРЕС ПО КООРДИНАТАМ
        reverseGeocode(position);
    });
});

// Функция записи координат в скрытые поля формы
function updateCoordsInputs(latlng) {
    const latInput = document.getElementById('lat-input');
    const lonInput = document.getElementById('lon-input');
    
    if (latInput && lonInput) {
        latInput.value = latlng.lat.toFixed(6);
        lonInput.value = latlng.lng.toFixed(6);
    }
}

// Функция обновления отображения координат
function updateDisplayCoords(latlng) {
    const displayLat = document.getElementById('display-lat');
    const displayLon = document.getElementById('display-lon');
    
    if (displayLat && displayLon) {
        displayLat.textContent = latlng.lat.toFixed(6);
        displayLon.textContent = latlng.lng.toFixed(6);
    }
}

// ========================================
// НОВАЯ ФУНКЦИЯ: ПОЛУЧЕНИЕ АДРЕСА ПО КООРДИНАТАМ (ОБРАТНЫЙ ГЕОКОДИНГ)
// ========================================
async function reverseGeocode(latlng) {
    const addressInput = document.getElementById('address-input');
    if (!addressInput) return;

    try {
        const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latlng.lat}&lon=${latlng.lng}&zoom=18&addressdetails=1`
        );
        const data = await response.json();

        if (data && data.display_name) {
            // Очищаем адрес от лишних запятых в конце
            let address = data.display_name;
            // Убираем лишние запятые в конце
            address = address.replace(/,+$/, '');
            // Убираем дублирующиеся пробелы
            address = address.replace(/\s+/g, ' ');
            
            addressInput.value = address;
            console.log('📍 Найден адрес:', address);
        } else {
            addressInput.value = 'Адрес не найден';
        }
    } catch (error) {
        console.error('Ошибка обратного геокодирования:', error);
        addressInput.value = 'Ошибка получения адреса';
    }
}

// Преобразование текста в координаты (прямой геокодинг)
async function geocodeAddress(address) {
    if (!address || !address.trim()) return;

    try {
        const response = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(address)}`
        );
        const data = await response.json();

        if (data && data[0]) {
            const coords = [parseFloat(data[0].lat), parseFloat(data[0].lon)];
            
            map.setView(coords, 16); 
            
            if (marker) {
                marker.setLatLng(coords);
            } else {
                marker = L.marker(coords, { draggable: true }).addTo(map);
            }
            
            updateCoordsInputs({lat: coords[0], lng: coords[1]});
            updateDisplayCoords({lat: coords[0], lng: coords[1]});
            
            // Обновляем адрес в поле ввода (чтобы был красивый формат)
            if (data[0].display_name) {
                const addressInput = document.getElementById('address-input');
                if (addressInput) {
                    let address = data[0].display_name;
                    address = address.replace(/,+$/, '');
                    address = address.replace(/\s+/g, ' ');
                    addressInput.value = address;
                }
            }
        } else {
            alert('Адрес не найден. Попробуйте указать более точный адрес.');
        }
    } catch (error) {
        console.error('Ошибка поиска:', error);
        alert('Ошибка при поиске адреса. Проверьте подключение к интернету.');
    }
}