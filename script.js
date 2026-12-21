/* ИСКРА — локальная демонстрация навигации, фильтров, форм и тестов. */
'use strict';
document.documentElement.classList.add('js');
const $ = (selector) => document.querySelector(selector);
const store = {
    get(key, fallback = '') {
        try { return localStorage.getItem('iskra:' + key) ?? fallback; } catch { return fallback; }
    },
    set(key, value) {
        try { localStorage.setItem('iskra:' + key, String(value)); return true; } catch { return false; }
    }
};
// Мобильное меню.
const menu = $('.menu-toggle');
const nav = $('#main-nav');
if (menu && nav) {
    menu.addEventListener('click', () => {
        const open = nav.classList.toggle('open');
        menu.setAttribute('aria-expanded', String(open));
        menu.textContent = open ? 'Закрыть' : 'Меню';
    });
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && nav.classList.contains('open')) {
            nav.classList.remove('open');
            menu.setAttribute('aria-expanded', 'false');
            menu.textContent = 'Меню';
            menu.focus();
        }
    });
}
// Поиск и комбинированные фильтры каталога.
const catalog = $('#catalog-form');
if (catalog) {
    const category = $('#category');
    const level = $('#level');
    const search = $('#search');
    const requested = new URLSearchParams(location.search).get('category');
    if (['design', 'code', 'english'].includes(requested)) category.value = requested;
    function filterCourses() {
        const query = search.value.trim().toLocaleLowerCase('ru');
        let count = 0;
        document.querySelectorAll('#course-grid .course-card').forEach((card) => {
            const visible = (category.value === 'all' || card.dataset.category === category.value)
                && (level.value === 'all' || card.dataset.level === level.value)
                && card.dataset.title.toLocaleLowerCase('ru').includes(query);
            card.hidden = !visible;
            if (visible) count += 1;
        });
        $('#search-status').textContent = 'Найдено направлений: ' + count;
        $('#empty-catalog').hidden = count !== 0;
    }
    catalog.addEventListener('submit', (event) => { event.preventDefault(); filterCourses(); });
    catalog.addEventListener('change', filterCourses);
    search.addEventListener('input', filterCourses);
    catalog.addEventListener('reset', () => setTimeout(filterCourses, 0));
    filterCourses();
}
// Запись на демонстрационный курс.
document.querySelectorAll('.enroll').forEach((link) => {
    link.addEventListener('click', () => store.set('enrolled', 'yes'));
});
function getProgress() { return Math.min(8, Math.max(3, Number(store.get('progress', '3')) || 3)); }
function setProgress(value) { store.set('progress', Math.max(getProgress(), value)); updateProgress(); }
function updateProgress() {
    const value = getProgress();
    const lesson = $('#lesson-progress');
    if (lesson) { lesson.value = value; $('#lesson-count').textContent = value + ' из 8 шагов'; }
    const profile = $('#profile-progress');
    if (profile) {
        profile.value = value;
        $('#profile-progress-text').textContent = value + ' из 8 шагов урока';
        const score = store.get('score');
        $('#profile-score').textContent = score === '' ? 'Тест ещё не пройден.' : 'Последний результат теста: ' + score + ' из 3.';
    }
}
updateProgress();
// Мини-проверка с объяснением.
const mini = $('#mini-quiz');
if (mini) mini.addEventListener('submit', (event) => {
    event.preventDefault();
    const correct = new FormData(mini).get('answer') === 'action';
    $('#mini-result').textContent = correct
        ? 'Верно! Главное действие помогает пользователю быстрее достичь цели.'
        : 'Попробуй ещё раз: важнее всего показать, какое действие нужно совершить.';
    if (correct) setProgress(4);
});
// Тест: оценка и объяснение каждого вопроса.
const test = $('#practice-form');
if (test) {
    const keys = ['b', 'a', 'c'];
    const comments = [
        'Дизайн начинается с понимания задачи пользователя.',
        'Подпись «Начать урок» ясно объясняет следующее действие.',
        'Шкала и число шагов вместе делают прогресс понятным.'
    ];
    test.addEventListener('submit', (event) => {
        event.preventDefault();
        const data = new FormData(test);
        let score = 0;
        const explanations = $('#explanations');
        explanations.replaceChildren();
        keys.forEach((key, index) => {
            const correct = data.get('q' + (index + 1)) === key;
            if (correct) score += 1;
            const item = document.createElement('li');
            item.textContent = (correct ? 'Верно. ' : 'Нужно повторить. ') + comments[index];
            explanations.append(item);
        });
        const saved = store.set('score', score);
        if (score === 3) setProgress(8);
        $('#practice-result').textContent = 'Результат: ' + score + ' из 3. ' + (score === 3 ? 'Отличная работа!' : 'Изучи пояснения и повтори тест.') + (saved ? '' : ' Результат не удалось сохранить в браузере.');
        explanations.hidden = false;
    });
    test.addEventListener('reset', () => {
        $('#practice-result').textContent = '';
        $('#explanations').hidden = true;
    });
}
// Формы сохраняют черновики только на устройстве; сетевой отправки нет.
function localDraft(formId, fields, key, statusId, message) {
    const form = $(formId);
    if (!form) return;
    try {
        const saved = JSON.parse(store.get(key, '{}'));
        fields.forEach((name) => { if (typeof saved[name] === 'string') form.elements.namedItem(name).value = saved[name]; });
    } catch { /* Повреждённый черновик не мешает заполнению. */ }
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(form));
        $(statusId).textContent = store.set(key, JSON.stringify(data)) ? message : 'Браузер не разрешил сохранить данные. Скопируй текст вручную.';
    });
}
localDraft('#question-form', ['topic', 'question'], 'question', '#question-status', 'Черновик сохранён в этом браузере. Вопрос не отправлен на сервер.');
localDraft('#case-form', ['solution'], 'case', '#case-status', 'Решение сохранено локально. Сверь его с критериями самопроверки.');
localDraft('#notes-form', ['notes'], 'notes', '#notes-status', 'Заметка сохранена на этом устройстве.');

// Поиск в справке и локальный черновик обращения.
const helpSearch = $('#help-search');
if (helpSearch) {
    helpSearch.addEventListener('input', () => {
        const query = helpSearch.value.trim().toLowerCase();
        const entries = document.querySelectorAll('#faq details');
        entries.forEach(entry => {
            entry.hidden = !entry.textContent.toLowerCase().includes(query);
        });
        $('#empty-help').hidden = Boolean($('#faq details:not([hidden])'));
    });
    localDraft('#support-form', ['topic', 'email', 'subject', 'message'], 'support',
        '#support-status', 'Черновик сохранён в этом браузере. Отправки на сервер нет.');
    const form = $('#support-form');
    document.querySelectorAll('[data-report]').forEach(link => {
        link.addEventListener('click', () => {
            form.elements.topic.value = 'Жалоба';
            form.elements.subject.value = 'Урок 3 · ' + link.dataset.report;
            $('#support-status').textContent = 'Укажи причину жалобы в описании.';
            form.elements.message.focus({preventScroll: true});
        });
    });
    form.addEventListener('input', () => { $('#support-status').textContent = ''; });
}
