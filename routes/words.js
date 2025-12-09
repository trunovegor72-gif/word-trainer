const express = require('express');
const router = express.Router();

// Хранилище слов в памяти
let words = [
  { id: 1, english: "hello", russian: "привет", learned: false },
  { id: 2, english: "world", russian: "мир", learned: false },
  { id: 3, english: "book", russian: "книга", learned: true }
];

// GET все слова (с query-параметрами)
router.get('/', (req, res) => {
  let result = [...words];
  
  // Фильтрация по статусу изучения
  if (req.query.learned === 'true') {
    result = result.filter(word => word.learned);
  } else if (req.query.learned === 'false') {
    result = result.filter(word => !word.learned);
  }
  
  res.json({ words: result, count: result.length });
});

// GET случайные слова для тренировки
router.get('/training', (req, res) => {
  const count = parseInt(req.query.count) || 5;
  const unlearnedWords = words.filter(word => !word.learned);
  
  // Если мало невыученных слов, используем все
  const sourceWords = unlearnedWords.length >= count ? unlearnedWords : words;
  
  // Перемешиваем и выбираем
  const shuffled = [...sourceWords].sort(() => Math.random() - 0.5);
  const trainingWords = shuffled.slice(0, count).map(word => ({
    ...word,
    questionType: Math.random() > 0.5 ? 'en-ru' : 'ru-en'
  }));
  
  res.json({ words: trainingWords });
});

// GET слово по ID
router.get('/:id', (req, res) => {
  const word = words.find(w => w.id === parseInt(req.params.id));
  if (!word) return res.status(404).json({ error: 'Слово не найдено' });
  res.json(word);
});

// POST добавить новое слово
router.post('/', (req, res) => {
  const { english, russian } = req.body;
  
  if (!english || !russian) {
    return res.status(400).json({ error: 'Нужны оба слова (english и russian)' });
  }
  
  const newWord = {
    id: words.length + 1,
    english: english.toLowerCase(),
    russian: russian.toLowerCase(),
    learned: false
  };
  
  words.push(newWord);
  res.status(201).json(newWord);
});

// PUT обновить слово
router.put('/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const index = words.findIndex(w => w.id === id);
  
  if (index === -1) {
    return res.status(404).json({ error: 'Слово не найдено' });
  }
  
  // Обновляем только разрешённые поля
  const allowedUpdates = ['english', 'russian', 'learned'];
  Object.keys(req.body).forEach(key => {
    if (allowedUpdates.includes(key)) {
      words[index][key] = req.body[key];
    }
  });
  
  res.json(words[index]);
});

// DELETE удалить слово
router.delete('/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const index = words.findIndex(w => w.id === id);
  
  if (index === -1) {
    return res.status(404).json({ error: 'Слово не найдено' });
  }
  
  const deletedWord = words.splice(index, 1)[0];
  res.json({ message: 'Слово удалено', word: deletedWord });
});

module.exports = router;