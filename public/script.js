class WordTrainer {
    constructor() {
        this.apiBase = '/api/words';
        this.currentTraining = [];
        this.currentIndex = 0;
        this.correctAnswers = 0;
        
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadWords();
    }

    bindEvents() {
        // Навигация по вкладкам
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                
                document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
                document.getElementById(e.target.dataset.tab + '-tab').classList.add('active');
                
                if (e.target.dataset.tab === 'words') {
                    this.loadWords();
                }
            });
        });

        // Тренировка
        document.getElementById('start-btn').addEventListener('click', () => this.startTraining());
        document.getElementById('check-btn').addEventListener('click', () => this.checkAnswer());
        document.getElementById('next-btn').addEventListener('click', () => this.nextQuestion());
        document.getElementById('answer-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.checkAnswer();
        });

        // Слова
        document.getElementById('refresh-btn').addEventListener('click', () => this.loadWords());

        // Добавление слова
        document.getElementById('add-btn').addEventListener('click', () => this.addWord());
    }

    async startTraining() {
        const count = document.getElementById('count-select').value;
        
        try {
            const response = await fetch(`${this.apiBase}/training?count=${count}`);
            const data = await response.json();
            
            if (data.words && data.words.length > 0) {
                this.currentTraining = data.words;
                this.currentIndex = 0;
                this.correctAnswers = 0;
                
                document.getElementById('training-area').classList.remove('hidden');
                this.showQuestion();
            } else {
                this.showFeedback('Тренировка не доступна. Добавьте слова.', 'error');
            }
        } catch (error) {
            console.error('Ошибка:', error);
            this.showFeedback('Ошибка при загрузке тренировки', 'error');
        }
    }

    showQuestion() {
        if (this.currentIndex >= this.currentTraining.length) {
            return this.finishTraining();
        }

        const word = this.currentTraining[this.currentIndex];
        
        // Обновляем прогресс
        const progress = (this.currentIndex / this.currentTraining.length) * 100;
        document.getElementById('progress-bar').style.width = `${progress}%`;
        document.getElementById('progress-text').textContent = 
            `Вопрос ${this.currentIndex + 1} из ${this.currentTraining.length}`;

        // Показываем вопрос
        if (word.questionType === 'en-ru') {
            document.getElementById('question-type').textContent = 'Переведите на русский:';
            document.getElementById('question-text').textContent = word.english;
        } else {
            document.getElementById('question-type').textContent = 'Переведите на английский:';
            document.getElementById('question-text').textContent = word.russian;
        }

        // Очищаем поле ввода
        document.getElementById('answer-input').value = '';
        document.getElementById('answer-input').focus();
        document.getElementById('feedback').classList.add('hidden');
        document.getElementById('next-btn').classList.add('hidden');
    }

    async checkAnswer() {
        const userAnswer = document.getElementById('answer-input').value.trim();
        if (!userAnswer) return;

        const word = this.currentTraining[this.currentIndex];
        const isEnRu = word.questionType === 'en-ru';
        const correctAnswer = isEnRu ? word.russian : word.english;
        const isCorrect = userAnswer.toLowerCase() === correctAnswer.toLowerCase();

        const feedback = document.getElementById('feedback');
        feedback.classList.remove('hidden');
        
        if (isCorrect) {
            this.correctAnswers++;
            feedback.textContent = '✅ Правильно!';
            feedback.className = 'feedback success';
        } else {
            feedback.textContent = `❌ Неправильно. Правильный ответ: ${correctAnswer}`;
            feedback.className = 'feedback error';
        }

        document.getElementById('next-btn').classList.remove('hidden');
    }

    nextQuestion() {
        this.currentIndex++;
        this.showQuestion();
    }

    finishTraining() {
        const score = Math.round((this.correctAnswers / this.currentTraining.length) * 100);
        alert(`Тренировка завершена!\nПравильных ответов: ${this.correctAnswers}/${this.currentTraining.length} (${score}%)`);
        
        document.getElementById('training-area').classList.add('hidden');
    }

    async loadWords() {
        const filter = document.getElementById('filter-select').value;
        let url = this.apiBase;
        if (filter) url += `?learned=${filter}`;

        try {
            const response = await fetch(url);
            const data = await response.json();
            
            const wordsList = document.getElementById('words-list');
            wordsList.innerHTML = '';

            data.words.forEach(word => {
                const wordCard = document.createElement('div');
                wordCard.className = `word-card ${word.learned ? 'learned' : ''}`;
                wordCard.innerHTML = `
                    <strong>${word.english}</strong> - ${word.russian}
                    <div>${word.learned ? '✅ Изучено' : '📖 Учу'}</div>
                    <div class="word-actions">
                        <button onclick="wordTrainer.toggleLearned(${word.id})">
                            ${word.learned ? 'Отметить как невыученное' : 'Отметить как выученное'}
                        </button>
                        <button onclick="wordTrainer.deleteWord(${word.id})" style="background:#dc3545">
                            Удалить
                        </button>
                    </div>
                `;
                wordsList.appendChild(wordCard);
            });
        } catch (error) {
            console.error('Ошибка:', error);
        }
    }

    async addWord() {
        const english = document.getElementById('english-input').value.trim();
        const russian = document.getElementById('russian-input').value.trim();

        if (!english || !russian) {
            this.showFeedback('Заполните оба поля', 'error', 'add-feedback');
            return;
        }

        try {
            const response = await fetch(this.apiBase, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ english, russian })
            });

            if (response.ok) {
                document.getElementById('english-input').value = '';
                document.getElementById('russian-input').value = '';
                this.showFeedback('Слово добавлено!', 'success', 'add-feedback');
                this.loadWords();
            } else {
                this.showFeedback('Ошибка при добавлении', 'error', 'add-feedback');
            }
        } catch (error) {
            console.error('Ошибка:', error);
            this.showFeedback('Ошибка при добавлении', 'error', 'add-feedback');
        }
    }

    async toggleLearned(id) {
        const word = this.findWordById(id);
        if (!word) return;

        try {
            await fetch(`${this.apiBase}/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ learned: !word.learned })
            });

            this.loadWords();
        } catch (error) {
            console.error('Ошибка:', error);
        }
    }

    async deleteWord(id) {
        if (!confirm('Удалить это слово?')) return;

        try {
            await fetch(`${this.apiBase}/${id}`, { method: 'DELETE' });
            this.loadWords();
        } catch (error) {
            console.error('Ошибка:', error);
        }
    }

    findWordById(id) {
        // В реальном приложении нужно запросить с сервера
        // Здесь упрощённая версия
        return null;
    }

    showFeedback(message, type, elementId = 'feedback') {
        const element = document.getElementById(elementId);
        element.textContent = message;
        element.className = `feedback ${type}`;
        element.classList.remove('hidden');

        setTimeout(() => {
            element.classList.add('hidden');
        }, 3000);
    }
}

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    window.wordTrainer = new WordTrainer();
});