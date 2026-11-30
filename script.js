// --- 1. БАЗА ДАННЫХ ---
const defaultDishes = [
    { id: 1, name: 'Овсянка', type: 'Завтрак', ingredients: ['Овсянка', 'Молоко', 'Мед'] },
    { id: 2, name: 'Омлет', type: 'Завтрак', ingredients: ['Яйца', 'Молоко', 'Сыр'] },
    { id: 3, name: 'Салат Цезарь', type: 'Обед', ingredients: ['Курица', 'Салат', 'Сухарики', 'Соус'] },
    { id: 4, name: 'Борщ', type: 'Обед', ingredients: ['Свекла', 'Капуста', 'Мясо', 'Картофель'] },
    { id: 5, name: 'Паста', type: 'Ужин', ingredients: ['Макароны', 'Сыр', 'Сливки'] },
    { id: 6, name: 'Стейк', type: 'Ужин', ingredients: ['Мясо', 'Специи'] },
    { id: 7, name: 'Творог', type: 'Завтрак', ingredients: ['Творог', 'Сметана'] }
];

const daysOfWeek = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];
const mealTypes = ['Завтрак', 'Обед', 'Ужин'];

// Переменные состояния
let dishes = JSON.parse(localStorage.getItem('dishes')) || [...defaultDishes];
let menu = JSON.parse(localStorage.getItem('menu')) || {};

// --- 2. ИНИЦИАЛИЗАЦИЯ И РЕНДЕР ---
function init() {
    renderCatalog();
    renderWeekGrid();
    updateShoppingList();
}

function saveData() {
    localStorage.setItem('dishes', JSON.stringify(dishes));
    localStorage.setItem('menu', JSON.stringify(menu));
}

function renderCatalog() {
    const catalog = document.getElementById('catalog-list');
    catalog.innerHTML = '';
    
    if (dishes.length === 0) {
        catalog.innerHTML = '<div class="empty">Каталог пуст</div>';
        return;
    }

    dishes.forEach(dish => {
        const div = document.createElement('div');
        div.className = 'dish-item';
        div.innerHTML = `
            <div class="dish-info">
                <strong>${dish.name}</strong>
                <span>${dish.type} | ${dish.ingredients.join(', ')}</span>
            </div>
            <button class="btn-del" onclick="deleteDish(${dish.id})">Удалить</button>
        `;
        catalog.appendChild(div);
    });
}

function renderWeekGrid() {
    const grid = document.getElementById('week-grid');
    grid.innerHTML = '';

    daysOfWeek.forEach(day => {
        const dayDiv = document.createElement('div');
        dayDiv.className = 'day-column';
        dayDiv.innerHTML = `<div class="day-title">${day}</div>`;

        mealTypes.forEach(meal => {
            const currentDishId = menu[`${day}_${meal}`] || '';
            const filteredDishes = dishes.filter(d => d.type === meal);

            let options = `<option value="">-- Выбрать --</option>`;
            filteredDishes.forEach(d => {
                options += `<option value="${d.id}" ${d.id == currentDishId ? 'selected' : ''}>${d.name}</option>`;
            });

            const slotDiv = document.createElement('div');
            slotDiv.className = 'meal-slot';
            slotDiv.innerHTML = `
                <label>${meal}</label>
                <select class="${currentDishId ? 'has-dish' : ''}" onchange="assignDish('${day}', '${meal}', this.value)">
                    ${options}
                </select>
            `;
            dayDiv.appendChild(slotDiv);
        });
        grid.appendChild(dayDiv);
    });
}

// --- 3. ЛОГИКА ---
function assignDish(day, meal, dishId) {
    if (dishId) {
        menu[`${day}_${meal}`] = parseInt(dishId);
    } else {
        delete menu[`${day}_${meal}`];
    }
    saveData();
    renderWeekGrid();
    updateShoppingList();
}

function deleteDish(id) {
    if (!confirm('Вы уверены, что хотите удалить блюдо из каталога?')) return;

    dishes = dishes.filter(d => d.id !== id);

    // Удаляем из меню, если оно там было назначено
    Object.keys(menu).forEach(key => {
        if (menu[key] === id) {
            delete menu[key];
        }
    });

    saveData();
    renderCatalog();
    renderWeekGrid();
    updateShoppingList();
}

function randomMenu() {
    if (dishes.length < 7) {
        alert('Недостаточно блюд в каталоге! Добавьте хотя бы 7 блюд.');
        return;
    }

    menu = {};

    daysOfWeek.forEach(day => {
        mealTypes.forEach(meal => {
            let available = dishes.filter(d => d.type === meal);
            if (available.length === 0) available = dishes; 

            const randomDish = available[Math.floor(Math.random() * available.length)];
            menu[`${day}_${meal}`] = randomDish.id;
        });
    });

    saveData();
    renderWeekGrid();
    updateShoppingList();
}

function clearMenu() {
    if (!confirm('Очистить всю сетку меню?')) return;
    menu = {};
    saveData();
    renderWeekGrid();
    updateShoppingList();
}

function updateShoppingList() {
    const ul = document.getElementById('shopping-ul');
    ul.innerHTML = '';

    let allIngredients = [];

    Object.values(menu).forEach(dishId => {
        const dish = dishes.find(d => d.id === dishId);
        if (dish) {
            dish.ingredients.forEach(ing => {
                allIngredients.push(ing);
            });
        }
    });

    const counts = {};
    allIngredients.forEach(ing => {
        counts[ing] = (counts[ing] || 0) + 1;
    });

    const keys = Object.keys(counts);
    if (keys.length === 0) {
        ul.innerHTML = '<li class="empty">Выберите блюда</li>';
        return;
    }

    keys.sort().forEach(ing => {
        const li = document.createElement('li');
        li.innerHTML = `
            <span>${ing}</span>
            <span class="qty">x${counts[ing]}</span>
        `;
        ul.appendChild(li);
    });
}

// --- 4. НОВЫЕ ФУНКЦИИ (Добавление и Сброс) ---

// Функция добавления нового блюда
function addDish() {
    const name = document.getElementById('new-name').value.trim();
    const type = document.getElementById('new-type').value;
    const ingredientsRaw = document.getElementById('new-ingredients').value.trim();

    if (!name || !ingredientsRaw) {
        alert('Заполните название и ингредиенты!');
        return;
    }

    // Превращаем строку "Мясо, Соль, Лук" в массив ['Мясо', 'Соль', 'Лук']
    const ingredients = ingredientsRaw.split(',').map(i => i.trim()).filter(i => i !== '');

    // Генерируем уникальный ID
    const newId = dishes.length > 0 ? Math.max(...dishes.map(d => d.id)) + 1 : 1;

    const newDish = {
        id: newId,
        name: name,
        type: type,
        ingredients: ingredients
    };

    dishes.push(newDish);
    
    saveData();
    renderCatalog();

    // Очищаем форму
    document.getElementById('new-name').value = '';
    document.getElementById('new-ingredients').value = '';
}

// Функция полного сброса (возвращает заводские блюда)
function resetApp() {
    if (!confirm('Это удалит все ваши изменения и вернет стандартный набор блюд. Продолжить?')) return;
    
    // Очищаем хранилище браузера
    localStorage.clear();
    
    // Возвращаем исходные данные
    dishes = [...defaultDishes];
    menu = {};
    
    // Сохраняем и перерисовываем
    saveData();
    renderCatalog();
    renderWeekGrid();
    updateShoppingList();
}

// Запуск при загрузке страницы
init();